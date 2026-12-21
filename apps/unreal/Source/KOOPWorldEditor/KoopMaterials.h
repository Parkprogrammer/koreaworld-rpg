#pragma once

#include "Engine/Texture2D.h"
#include "KoopArc.h"
#include "Materials/MaterialExpressionVectorParameter.h"
#include "Materials/Material.h"
#include "Materials/MaterialExpressionTextureSample.h"
#include "Materials/MaterialExpressionMultiply.h"
#include "Materials/MaterialExpressionCustom.h"
#include "Materials/MaterialExpressionScalarParameter.h"
#include "Materials/MaterialExpressionTextureCoordinate.h"
#include "Materials/MaterialExpressionTime.h"
#include "Materials/MaterialExpressionVertexInterpolator.h"
#include "Materials/MaterialExpressionVertexColor.h"
#include "Materials/MaterialExpressionWorldPosition.h"

namespace KoopMaterials
{
// The only shader sources are compiled into the editor module. External mesh
// files can supply geometry and numbers, never shader text or module names.
template <typename T>
T* Node(UMaterial* M, int32 X, int32 Y)
{
    T* E = NewObject<T>(M);
    E->MaterialExpressionEditorX = X;
    E->MaterialExpressionEditorY = Y;
    M->GetExpressionCollection().AddExpression(E);
    return E;
}

inline void Input(UMaterialExpressionCustom* Out, const TCHAR* Name, UMaterialExpression* Value)
{
    FCustomInput& Link = Out->Inputs.AddDefaulted_GetRef();
    Link.InputName = FName(Name);
    Link.Input.Connect(0, Value);
}

struct FLayer
{
    UTexture2D* Texture;
    int32 UV;
    EMaterialSamplerType Sampler;
};

inline void Create(UMaterial* M, const FString& Style, bool DoubleSided, const TMap<FString, FLayer>& Layers,
    const FString& Alpha)
{
    M->PreEditChange(nullptr);
    M->SetShadingModel(MSM_DefaultLit);
    M->TwoSided = DoubleSided;
    M->bUsedWithInstancedStaticMeshes = true;
    const bool bBlend = Alpha == TEXT("Blend");
    M->bUsedWithNanite = !bBlend;
    if (bBlend)
    {
        M->BlendMode = BLEND_Translucent;
        M->TranslucencyLightingMode = TLM_SurfacePerPixelLighting;
    }
    else if (Alpha.StartsWith(TEXT("Mask")))
    {
        M->BlendMode = BLEND_Masked;
        M->OpacityMaskClipValue = FCString::Atoi(*Alpha.Mid(4)) / 1000000.f;
    }
    auto* Data = M->GetEditorOnlyData();
    auto Param = [M](const TCHAR* Key, float Default, int32 Y)
    {
        auto* S = Node<UMaterialExpressionScalarParameter>(M, -850, Y);
        S->ParameterName = FName(Key);
        S->DefaultValue = Default;
        S->UpdateParameterGuid(true, true);
        return S;
    };
    auto* Base = Node<UMaterialExpressionVertexColor>(M, -850, -750);
    UMaterialExpressionMultiply* Opacity = nullptr;
    if (!Alpha.IsEmpty())
    {
        // Vertex alpha includes the glTF baseColorFactor. The alpha
        // channel of the colour texture is linear even when RGB is sRGB.
        Opacity = Node<UMaterialExpressionMultiply>(M,-350,-1220);
        Opacity->A.Connect(4,Base);
        Opacity->ConstB = 1.f;
        if (bBlend) Data->Opacity.Connect(0,Opacity);
        else Data->OpacityMask.Connect(0,Opacity);
    }
    auto* Position = Node<UMaterialExpressionWorldPosition>(M, -850, -600);
    auto* UV = Node<UMaterialExpressionTextureCoordinate>(M, -850, -450);
    auto* Tag = Node<UMaterialExpressionTextureCoordinate>(M, -850, -300);
    Tag->CoordinateIndex = 1;
    auto* Clock = Node<UMaterialExpressionTime>(M, -850, -150);
    auto* Night = Param(TEXT("Night"), 0, 0);
    auto* Rain = Param(TEXT("Wetness"), 0, 1730);
    auto* Snow = Param(TEXT("SnowCover"), 0, 1890);
    auto* Roughness = Param(TEXT("SurfaceRoughness"), .83f, 230);
    auto* Metallic = Param(TEXT("SurfaceMetal"), 0, 410);
    UMaterialExpressionCustom* Glow = nullptr;
    Data->Roughness.Connect(0, Roughness);
    Data->Metallic.Connect(0, Metallic);
    Data->Specular.Connect(0, Param(TEXT("SurfaceSpecular"), .5f, 580));
    auto Custom = [&](const TCHAR* Title, const FString& Code, int32 Y)
    {
        auto* E = Node<UMaterialExpressionCustom>(M, -400, Y);
        E->Description = Title;
        E->Code = Code;
        E->OutputType = CMOT_Float3;
        E->Inputs.Reset();
        Input(E, TEXT("Tint"), Base);
        Input(E, TEXT("Pcm"), Position);
        Input(E, TEXT("Ribbon"), UV);
        Input(E, TEXT("RoadTag"), Tag);
        Input(E, TEXT("SecondsInScene"), Clock);
        Input(E, TEXT("NightAmount"), Night);
        Input(E, TEXT("Wetness"), Rain);
        Input(E, TEXT("SnowCover"), Snow);
        return E;
    };
    if (Style == TEXT("wall") || Style == TEXT("shop") || Style == TEXT("glass"))
    {
        // World-aligned glass and inset frames on proxy buildings. Lighting
        // is illustrative. It does not create residents or simulate rooms.
        const FString Grid = TEXT(
            "float3 p=Pcm*.01; float3 n=normalize(cross(ddx(p),ddy(p)));\n"
            "float2 xy=float2(abs(n.x)>abs(n.y)?p.y:p.x,p.z);\n"
            "float2 q=xy/float2(2.68,3.15); float2 d=abs(frac(q)-.5);\n"
            "float2 aa=clamp(fwidth(q)*.55,.001,.35); float2 size=float2(.315,.266);\n"
            "float2 pane=1-smoothstep(size-aa,size+aa,d);\n"
            "float glass=pane.x*pane.y*smoothstep(.006,.014+aa.x,d.x)*step(abs(n.z),.45);\n"
            "float rnd=frac(sin(dot(floor(q),float2(13.105,53.23)))*3928.453);\n");
        Data->BaseColor.Connect(0, Custom(TEXT("Facade"), Grid + TEXT(
            "float3 sky=lerp(float3(.036,.073,.11),float3(.20,.32,.43),rnd);\n"
            "return lerp(Tint*.86,sky,glass);"), -610));
        Data->EmissiveColor.Connect(0, Custom(TEXT("Evening windows"), Grid + TEXT(
            "return lerp(float3(1,.48,.20),float3(.9,.84,.67),frac(rnd*11))*"
            "glass*step(.64,rnd)*NightAmount*(.8+2*rnd);"), -290));
    }
    else if (Style == TEXT("road"))
    {
        // Decode at vertices before UE interpolates any amount of paint.
        // Adjacent vertices often carry different suppression bits. Decoding
        // an interpolated integer would draw random lines in the junction.
        auto* LaneCode = Node<UMaterialExpressionTextureCoordinate>(M, -1660, -1310);
        auto* MarkCode = Node<UMaterialExpressionTextureCoordinate>(M, -1660, -1140);
        LaneCode->CoordinateIndex = 2;
        MarkCode->CoordinateIndex = 3;
        auto Interpolate = [&](UMaterialExpressionCustom* Source, int32 Y)
        {
            Source->Inputs.Reset();
            Source->OutputType = CMOT_Float4;
            Source->MaterialExpressionEditorX = -1380;
            Input(Source, TEXT("LaneCode"), LaneCode);
            Input(Source, TEXT("MarkCode"), MarkCode);
            auto* Varying = Node<UMaterialExpressionVertexInterpolator>(M, -1030, Y);
            Varying->Input.Connect(0, Source);
            return Varying;
        };
        const FString Fields = TEXT(
            "float valid=step(512.,LaneCode.y);\n"
            "float code=valid*(fmod(LaneCode.x,512.)+(LaneCode.y-512.)*512.);\n"
            "float bus=step(131072.,code);code-=bus*131072.;\n"
            "float median=floor(code/512.),band=floor((median-1.)/9.),gap=3.+frac((median-1.)/9.)*9.;\n"
            "gap=round(gap);gap+=max(0.,gap-7.)+max(0.,gap-8.)+step(11.,gap);\n"
            "float bit0=fmod(MarkCode.x,2.);\n");
        auto* Stroke = Interpolate(Custom(TEXT("Road strokes"), Fields + TEXT(
            "float3 bits=float3(code,code*.5,code*.25);\n"
            "float3 lines=fmod(floor(bits),2.)-fmod(floor(bits*.125),2.);\n"
            "return float4(lines,fmod(floor(code/256.),2.)-lerp(median,11.+gap,bus));\n"), -2050), -2050);
        auto* Control = Interpolate(Custom(TEXT("Road controls"), Fields + TEXT(
            "float x=fmod(floor(code/64.),2.);\n"
            "x=lerp(x,2.,bit0)-bus*max(3.,gap);\n"
            "float offset=bus*.5*(band-13.+max(0.,band-20.));\n"
            "return float4(x,fmod(floor(code/128.),2.),offset,valid>0?0:LaneCode.x);\n"), -1770), -1770);
        auto* Breaks = Interpolate(Custom(TEXT("Road interruptions"), Fields + TEXT(
            "float low=valid*MarkCode.x,high=valid*(MarkCode.y+floor(LaneCode.x/512.)*2048.);\n"
            "float start=floor(low/256.)+8.*fmod(high,32.)-128.;\n"
            "float end=floor(high/32.)-64.;\n"
            "return float4(fmod(floor(low/float2(64.,128.)),2.),start,end);\n"), -1490), -1490);
        auto* Survey = Interpolate(Custom(TEXT("Road surveys"), Fields + TEXT(
            "float low=valid*MarkCode.x;\n"
            "float4 fields=fmod(floor(low/float4(32.,4.,8.,16.)),2.);\n"
            "fields.x+=.25*fmod(floor(.5*low),2.);\n"
            "return fields;\n"), -1210), -1210);
        auto* Markings = Custom(TEXT("Lane and crossing paint"), TEXT(
            "float2 uv=Ribbon; float tag=RoadTag.x; float3 c=Tint*.85;\n"
            "float ax=fwidth(uv.x)*5.,az=fwidth(uv.y)*5.;\n"
            "float aa=clamp(ax,.015,.16);\n"
            "float coverage=1.-smoothstep(.16,1.25,ax);\n"
            "if(tag>9.5) {\n"
            "    float bits=floor(tag+.5),flags=fmod(bits,16.);\n"
            "    float ow=fmod(flags,2.),bus=fmod(floor(flags*.5),2.);\n"
            "    float ring=fmod(floor(flags*.25),2.),express=floor(flags*.125);\n"
            "    float sharedBus=bus*ring;bus-=sharedBus;ring-=sharedBus;\n"
            "    float one=max(ow,ring);\n"
            "    float fullWidth=max(.1,floor(bits/16.)*.1);\n"
            "    float taper=max(0.,64.*(tag-bits-.375));\n"
            "    float hw=max(.1,fullWidth-.5*taper), x=uv.x*5.*hw/fullWidth;\n"
            "    float along=uv.y*5.,jd=RoadTag.y*24.-6.;\n"
            "    float offset=.5*Control.z;\n"
            "    fullWidth+=offset; hw+=offset; x+=offset;\n"
            "    float median=max(0.,-.05*(Stroke.w+1.)), origin=.5;\n"
            "    bool sharedRoad=median>=.49 && ow>.5 && express<.5;\n"
            "    if(sharedRoad) {\n"
            "        origin=median;x=abs(x+hw-median)-hw+median;\n"
            "        if(Control.x< -1.5){origin=median-.05*Control.x;bus=1.;}\n"
            "    }\n"
            "    float a=abs(x),island=(1.-one)*median*step(.5,Survey.x);\n"
            "    float span=one>.5?max(2.8,fullWidth*2.-1.):max(2.2,hw-.5-island);\n"
            "    float count=floor((tag-bits)*32.+.5);\n"
            "    if(count<.5||count>11.5) count=max(1.,floor(span/(one>.5?3.2:3.15)+.35));\n"
            "    float pitch=sharedRoad?3.15:span/count;\n"
            "    float left=x+hw-origin;\n"
            "    float lane=(one>.5?left:a-island)/pitch;\n"
            "    if(sharedRoad) count=min(count+max(0.,floor(Control.z/pitch+.5)),floor((span+.5-origin)/pitch+.35));\n"
            "    float edgeF=lerp(smoothstep(.6,1.3,jd),1.,ring)*(1.-step(.5,Control.y));\n"
            "    float keep=1.-smoothstep(-.5,0.,min(Breaks.z,Breaks.w));\n"
            "    float centreF=lerp(smoothstep(4.3,4.75,jd),1.,ring)*keep*(1.-step(.5,Stroke.w));\n"
            "    float divF=lerp(smoothstep(5.5,5.95,jd),1.,ring)*keep;\n"
            "    float busF=(1.-ring)*(1.-express)*smoothstep(4.6,5.05,jd);\n"
            "    float centre=0.,white=0.,blue=0.;\n"
            "    if(one<.5){\n"
            "        if((count>=2. && Control.x<.5)||Survey.x>.5) centre=1.-smoothstep(.075-aa,.075+aa,abs(a-max(.145,island)));\n"
            "        else if(hw>=3.2||Survey.x>.125) centre=1.-smoothstep(.08-aa,.08+aa,a);\n"
            "    } else if(ring<.5 && (hw>=6.5||sharedRoad) && Control.x<.5 && (median>0.||x+hw>=0.)){\n"
            "        centre=1.-smoothstep(.075-aa,.075+aa,abs(abs(x+hw-median)-max(max(.145,.52-median),-.05*Control.x)));\n"
            "    }\n"
            "    if((sharedRoad && Control.x>=.5 && Survey.x>.125)||(one<.5 && Control.x>=1.5)){\n"
            "        centre=0.;white=centreF*(1.-smoothstep(.08-aa,.08+aa,sharedRoad?abs(left):a));\n"
            "    }\n"
            "    if((hw>=3.|| (hw>=2.65 && ow>.5)) && (ow<.5 || Breaks.x+2.*Breaks.y<1.25)){\n"
            "        white=max(white,edgeF*(1.-smoothstep(.085-aa,.085+aa,abs(x-(hw-.52)))));\n"
            "        if(one<.5 || ring>.5 || (hw<6.5 && !sharedRoad))\n"
            "            white=max(white,edgeF*(1.-smoothstep(.085-aa,.085+aa,abs(x+(hw-.52)))));\n"
            "    }\n"
            "    float n=floor(lane+.5),slot=frac(((one>.5||x<0.)?n-1.:-n)/3.)*3.;\n"
            "    float covered=slot<.5?Survey.y:slot<1.5?Survey.z:Survey.w;\n"
            "    float style=slot<.5?Stroke.x:slot<1.5?Stroke.y:Stroke.z;\n"
            "    float dedicated=bus*max(step(6.5,hw),step(1.5,-Control.x));\n"
            "    float skipBus=(1.-express)*max(dedicated*step(abs(n-1.),.1),sharedBus*step(abs(n-count+1.),.1));\n"
            "    if(Stroke.w<.5 && covered<.5 && count>=2. && a<=hw-.45 && n>=.5 && n<=count-.5-taper/pitch) {\n"
            "        float period=ring>.5?4.4:8.,duty=ring>.5?.45:.375;\n"
            "        float blur=clamp(.5*az/period,.002,.18);\n"
            "        float phase=abs(frac(along/period-.5*duty+.5)-.5);\n"
            "        float dash=lerp(1.-smoothstep(.5*duty-blur,.5*duty+blur,phase),duty,smoothstep(.32,1.,az/period));\n"
            "        float solid=style>.5?1.:style<-.5?0.:(1.-ring)*(1.-smoothstep(11.5,13.5,jd));\n"
            "        white=max(white,(1.-skipBus)*max(dash,solid)*divF*(1.-smoothstep(.075-aa,.075+aa,abs(lane-n)*pitch)));\n"
            "    }\n"
            "    if(busF>.01 && (dedicated>.5||sharedBus>.5) && count>=2.) {\n"
            "        float gap=abs((one>.5?left:a)-(sharedBus>.5?count-1.:1.)*pitch);\n"
            "        blue=busF*keep*(1.-smoothstep(.065-aa,.065+aa,abs(gap-.12)));\n"
            "    }\n"
            "    float grain=.975+.025*sin(dot(Pcm.xy,float2(.087,.041))+sin(Pcm.x*.003));\n"
            "    c=lerp(Tint*.75*grain,float3(.69,.69,.65),saturate(white*coverage));\n"
            "    c=lerp(c,float3(.81,.5,.05),saturate(centre*centreF*coverage));\n"
            "    c=lerp(c,float3(.055,.28,.65),saturate(blue*coverage));\n"
            "}\n"
            "else if(tag>=1.99 && tag<2.5) {\n"
            "    float h=fmod(RoadTag.y,32.),px=clamp(ax*.2,.016,.11);\n"
            "    float across=uv.x+(tag>2.1?Control.w:0.);\n"
            "    float z=abs(frac(abs(across)/.96+.5*floor((h-.275)/.48))-.5);\n"
            "    float mark=(1.-smoothstep(.24-px,.24+px,z))*smoothstep(0.,.05,uv.y)*(1.-smoothstep(3.55,3.6,uv.y))*step(abs(uv.x),h-.52);\n"
            "    if(RoadTag.y>=64. && (uv.x>.24||RoadTag.y>=96.))\n"
            "        mark=max(mark,(1.-smoothstep(.20,.27,abs(uv.y-5.285)))*step(abs(uv.x),h-.45));\n"
            "    c=lerp(c,float3(.68,.68,.65),mark);\n"
            "}\n"
            "else if(tag>4.5 && tag<5.5) {\n"
            "    c=lerp(float3(.78,.47,.03),float3(.68,.67,.63),step(.5,frac((uv.x+uv.y)*.82)));\n"
            "}\n"
            "else if(tag>5.5 && tag<7.5) {\n"
            "    float h=RoadTag.y,t=tag<6.5?abs(uv.y-h):h*abs(uv.y-1.8)/1.8;\n"
            "    float w=clamp(ax*.2,.01,.1),z=abs(frac(abs(uv.x)+.5)-.5);\n"
            "    float edge=smoothstep(h-.25-w,h-.25+w,t)*(1.-smoothstep(.24-w,.24+w,z));\n"
            "    c=lerp(float3(.255,.068,.044),float3(.67,.66,.62),edge);\n"
            "}\n"
            "else if(abs(tag-8.)<.5) {\n"
            "    float x=abs(uv.x),w=RoadTag.y-x;\n"
            "    float hatch=max(1.-smoothstep(.15,.2,w),smoothstep(.28,.34,w)*(1.-smoothstep(.065,.082,abs(frac((uv.y-.8*x)*.46+.5)-.5))));\n"
            "    c=lerp(float3(.041,.046,.059),float3(.63,.63,.59),hatch);\n"
            "}\n"
            "float xroad=uv.x*5.; float lane=floor(xroad/3.2+.5)*3.2;\n"
            "float laneDist=abs(abs(xroad-lane)-.79);\n"
            "float track=(1-smoothstep(.08,.33+fwidth(xroad),laneDist))*step(9.5,tag);\n"
            "float patch=.93+.07*sin(Pcm.x*.013+sin(Pcm.y*.009));\n"
            "float snow=saturate(SnowCover*patch*(.77-.52*track));\n"
            "return lerp(c*(1.-.36*Wetness),float3(.76,.81,.86),snow);"), -620);
        Input(Markings,TEXT("Stroke"),Stroke);
        Input(Markings,TEXT("Control"),Control);
        Input(Markings,TEXT("Breaks"),Breaks);
        Input(Markings,TEXT("Survey"),Survey);
        Data->BaseColor.Connect(0,Markings);
        auto* Film = Custom(TEXT("Rain film"), TEXT(
            "float2 p=Pcm.xy*.01; float d=length(fwidth(p));\n"
            "float pool=smoothstep(.3,.88,sin(.73*p.x+.59*p.y)*cos(.41*p.x-1.27*p.y));\n"
            "float cover=Wetness*(.72+.28*pool*(1.-smoothstep(.15,1.4,d)));\n"
            "return lerp(lerp(.84,.12,cover),.92,SnowCover);"), 180);
        Film->OutputType = CMOT_Float1;
        Data->Roughness.Connect(0, Film);
        Data->EmissiveColor.Connect(0, Custom(TEXT("Street light pools"), TEXT(
            "float s=sin(Ribbon.y*.9)*.5+.5;return float3(1.,.59,.25)*NightAmount*"
            "(.018+.10*s*s)*smoothstep(400.,1100.,RoadTag.x);"), -310));
    }
    else if (Style == TEXT("terrain"))
    {
        // Signed vertical distance from the same triangles that are visible.
        // Negative values are dry. Do not wet roads or the distant relief.
        const FString Bank = TEXT(
            "float edge=smoothstep(.05,.94,Ribbon.y);\n"
            "float wet=edge*smoothstep(-.095,.012,Ribbon.x);\n");
        Data->BaseColor.Connect(0, Custom(TEXT("Alluvial bank"), Bank + TEXT(
            "float2 p=float2(Pcm.y,-Pcm.x)*.01; float px=length(fwidth(p));\n"
            "float close=1-smoothstep(.08,.46,px); float gravel=1-smoothstep(.01,.084,px);\n"
            "float band=edge*smoothstep(-.38,-.12,Ribbon.x);\n"
            "float speckle=frac(52.982*frac(dot(floor(p*20),float2(.06711,.00583))))-.5;\n"
            "float grain=.21*speckle*gravel+.063*sin(p.x*3.6+sin(p.y*4.1))*cos(p.y*2.1)*close;\n"
            "float3 sediment=lerp(Tint,float3(.24,.203,.154),band*.57);\n"
            "float damp=max(wet,.72*Wetness); float3 dry=sediment*(1+grain*band)*(1-.39*damp);\n"
            "return lerp(dry,float3(.81,.85,.91),saturate(SnowCover*(1.-wet)*(.87+.13*sin(p.x+p.y))));"), -620));
        auto* Sheen = Custom(TEXT("Wet gravel"), Bank + TEXT(
            "return lerp(lerp(.89,.36,max(wet,.65*Wetness)),.94,SnowCover*(1.-wet));"), -310);
        Sheen->OutputType = CMOT_Float1;
        Data->Roughness.Connect(0, Sheen);
    }
    else if (Style == TEXT("water"))
    {
        M->bTangentSpaceNormal = false;
        // Absorption and surface slopes are illustrative. No transparency or
        // extra scene pass. Default-lit water reflects through the active RHI.
        const FString Stream = TEXT(
            "float2 p=float2(Pcm.y,-Pcm.x)*.01; float t=SecondsInScene;\n"
            "float depth=max(0.,Ribbon.x); float px=length(fwidth(p));\n");
        Data->BaseColor.Connect(0, Custom(TEXT("Ui Stream bed"), Stream + TEXT(
            "float light=.5+.25*sin(dot(p,float2(1.3,.71))+.62*t)+.25*cos(p.y*.93+t*.37);\n"
            "float3 grit=float3(.164,.147,.095)*(.9+.16*light);\n"
            "float3 body=float3(.012,.073,.09)*(.9+.16*light);\n"
            "return lerp(body,grit,exp(-depth*float3(10.,6.,5.)));"), -620));
        // Advection happens in world metres. Cross-fade two bounded offsets
        // instead of projecting large absolute positions on a turning tangent.
        // The current remains continuous across tile edges and phase wraps.
        auto* Ripples = Custom(TEXT("Moving ripple normal"), Stream + TEXT(
            "float fine=1-smoothstep(.018,.12,px); float broad=1-smoothstep(.16,1.6,px);\n"
            "float medium=1-smoothstep(.07,.49,px); float cycle=frac(t*.25);\n"
            "float fade=smoothstep(0,1,abs(2*cycle-1)); float2 slope=0;\n"
            "[unroll] for(int j=0;j<2;++j){\n"
            "float2 q=p-RoadTag*(frac(cycle+.5*j)*4-2);\n"
            "float bend=sin(dot(q,float2(.75,-.35))+.43*t)+.68*cos(dot(q,float2(.32,.41))-.62*t);\n"
            "float2 w=float2(.42,.91)*.026*cos(dot(q,float2(1.45,3.15))-.85*t+bend)*broad;\n"
            "w+=float2(-.31,.95)*.018*sin(dot(q,float2(-3.27,9.96))-1.1*t+bend)*medium;\n"
            "w+=float2(.93,.37)*.015*cos(dot(q,float2(5.4,2.1))-.88*t-bend)*medium;\n"
            "w+=float2(.97,-.25)*.012*cos(dot(q,float2(34.,-9.))-2.2*t+2*bend)*fine;\n"
            "slope+=w*(j==0?1-fade:fade); }\n"
            "if(Hit0.z>0 && fine>0){ float3 hits[6]={Hit0,Hit1,Hit2,Hit3,Hit4,Hit5};\n"
            "[unroll] for(int k=0;k<6;++k){ float age=hits[k].z; if(age<=0) continue;\n"
            "float2 delta=p-hits[k].xy-RoadTag*age*.45; float r=max(.001,length(delta));\n"
            "float ring=r-.055-1.12*age; float envelope=exp2(-95*ring*ring)*(1-smoothstep(.12,.8,age));\n"
            "slope+=.16*fine*envelope*sin(ring*54)*delta/r; }}\n"
            "slope*=smoothstep(.003,.13,depth);\n"
            "return normalize(float3(slope.y,-slope.x,1.));"), -300);
        for (int32 Index = 0; Index < KoopArc::RippleSlots; ++Index)
        {
            const FString Key = FString::Printf(TEXT("Hit%d"), Index);
            auto* Hit = Node<UMaterialExpressionVectorParameter>(M, -1450, Index * 170);
            Hit->ParameterName = FName(*Key);
            Hit->DefaultValue = FLinearColor::Black;
            Hit->UpdateParameterGuid(true, true);
            Input(Ripples, *Key, Hit);
        }
        Data->Normal.Connect(0, Ripples);
        auto* Clarity = Custom(TEXT("Water roughness"), Stream + TEXT(
            "return .148+.11*(1-smoothstep(.006,.12,depth))+.065*smoothstep(.13,1.6,px);"), 40);
        Clarity->OutputType = CMOT_Float1;
        Data->Roughness.Connect(0, Clarity);
        Data->Specular.Connect(0, Param(TEXT("InterfaceSpecular"), .255f, 760));
    }
    else
    {
        Data->BaseColor.Connect(0, Base);
        Glow = Custom(TEXT("Lens"), TEXT("return float3(LensR,LensG,LensB)*lerp(.12,1.,NightAmount);"), -500);
        Input(Glow, TEXT("LensR"), Param(TEXT("LensR"), 0, 760));
        Input(Glow, TEXT("LensG"), Param(TEXT("LensG"), 0, 910));
        Input(Glow, TEXT("LensB"), Param(TEXT("LensB"), 0, 1060));
        Data->EmissiveColor.Connect(0, Glow);
    }
    if (!Layers.IsEmpty() && Glow)
    {
        auto Sample = [&](const FLayer& Layer, int32 Y)
        {
            auto* Tex = Node<UMaterialExpressionTextureSample>(M, -1560, Y);
            Tex->Texture = Layer.Texture;
            Tex->SamplerType = Layer.Sampler;
            Tex->Coordinates.Connect(0, Layer.UV ? Tag : UV);
            return Tex;
        };
        if (const auto* Layer = Layers.Find(TEXT("albedo")))
        {
            auto* E = Custom(TEXT("Albedo"), TEXT("return Tint * ColourMap;"), -880);
            auto* Colour = Sample(*Layer, -950);
            Input(E, TEXT("ColourMap"), Colour);
            if (Opacity) Opacity->B.Connect(4,Colour);
            Data->BaseColor.Connect(0, E);
        }
        if (const auto* Layer = Layers.Find(TEXT("normal")))
        {
            auto* E = Custom(TEXT("Tangent relief"),
                TEXT("return normalize(float3(NMap.xy*NormalScale,max(.0001,NMap.z)));"), 60);
            Input(E, TEXT("NMap"), Sample(*Layer, -610));
            Input(E, TEXT("NormalScale"), Param(TEXT("NormalScale"), 1, 1320));
            Data->Normal.Connect(0, E);
        }
        if (const auto* Layer = Layers.Find(TEXT("orm")))
        {
            auto* Packed = Sample(*Layer, -270);
            auto* R = Custom(TEXT("Roughness"), TEXT("return RM.g*Factor;"), 370);
            R->OutputType = CMOT_Float1;
            Input(R, TEXT("RM"), Packed);
            Input(R, TEXT("Factor"), Roughness);
            Data->Roughness.Connect(0, R);
            auto* Metal = Custom(TEXT("Metalness"), TEXT("return RM.b*Factor;"), 690);
            Metal->OutputType = CMOT_Float1;
            Input(Metal, TEXT("RM"), Packed);
            Input(Metal, TEXT("Factor"), Metallic);
            Data->Metallic.Connect(0, Metal);
        }
        if (const auto* Layer = Layers.Find(TEXT("ao")))
        {
            auto* AO = Custom(TEXT("Occlusion"), TEXT("return lerp(1.,OcclusionMap.r,Amount);"), 1010);
            AO->OutputType = CMOT_Float1;
            Input(AO, TEXT("OcclusionMap"), Sample(*Layer, 70));
            Input(AO, TEXT("Amount"), Param(TEXT("Occlusion"), 1, 1500));
            Data->AmbientOcclusion.Connect(0, AO);
        }
        if (const auto* Layer = Layers.Find(TEXT("glow")))
        {
            auto* E = Custom(TEXT("Emission"), TEXT("return LensRGB * GlowMap;"), 1330);
            Input(E, TEXT("GlowMap"), Sample(*Layer, 410));
            Input(E, TEXT("LensRGB"), Glow);
            Data->EmissiveColor.Connect(0, E);
        }
    }
    M->PostEditChange();
}
}
