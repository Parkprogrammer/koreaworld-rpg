#pragma once

#include "Engine/Texture2D.h"
#include "KoopArc.h"
#include "Materials/MaterialExpressionVectorParameter.h"
#include "Materials/Material.h"
#include "Materials/MaterialExpressionTextureSample.h"
#include "Materials/MaterialExpressionMultiply.h"
#include "Materials/MaterialExpressionCustom.h"
#include "Materials/MaterialExpressionDepthFade.h"
#include "Materials/MaterialExpressionScalarParameter.h"
#include "Materials/MaterialExpressionTextureCoordinate.h"
#include "Materials/MaterialExpressionTime.h"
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

inline void Input(UMaterialExpressionCustom* Out, const TCHAR* Name, UMaterialExpression* Value, int32 Output=0)
{
    FCustomInput& Link = Out->Inputs.AddDefaulted_GetRef();
    Link.InputName = FName(Name);
    Link.Input.Connect(Output, Value);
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
    if (Style==TEXT("weather"))
    {
        M->SetShadingModel(MSM_Unlit);
        auto Vector=[M](const TCHAR* Key,int32 Y)
        {
            auto* V=Node<UMaterialExpressionVectorParameter>(M,-850,Y);
            V->ParameterName=FName(Key);
            V->UpdateParameterGuid(true,true);
            return V;
        };
        auto* Corner=Node<UMaterialExpressionTextureCoordinate>(M,-850,-1000);
        auto* Identity=Node<UMaterialExpressionTextureCoordinate>(M,-850,-850);
        Identity->CoordinateIndex=1;
        auto* Fall=Vector(TEXT("Fall"),-720);
        auto WeatherCustom=[&](const TCHAR* Title,const FString& Code,int32 Y)
        {
            auto* E=Node<UMaterialExpressionCustom>(M,-380,Y);
            E->Description=Title;
            E->Code=Code;
            E->Inputs.Reset();
            Input(E,TEXT("Ribbon"),Corner);
            Input(E,TEXT("Fall"),Fall);
            return E;
        };
        // No scene texture, world-position or pixel-only operations in WPO.
        auto* Move=WeatherCustom(TEXT("Weather motion"),TEXT(
            "// RoadTag holds two exact 8-bit integers even on half-precision UVs.\n"
            "uint id = uint(RoadTag.x+.5) + 256u*uint(RoadTag.y+.5);\n"
            "bool outer = (id%3u)==0u;\n"
            "bool flakes = Fall.y>.5;\n"
            "float2 corner = 2.*Ribbon-1.;\n"
            "float3 rest = float3(outer ? 1. : -1.,corner)*8192.;\n"
            "uint4 h = (id+1u)*uint4(48611u,7331u,26713u,38351u);\n"
            "h ^= h >> 16; h *= 0x7feb352du; h ^= h >> 15; h *= 0x846ca68bu; h ^= h >> 16;\n"
            "float4 seed = float4(h >> 8)*(1./16777216.);\n"
            "if (seed.w>=Fall.x) return -rest;\n"
            "float scale = float((h.w ^ h.x) & 65535u)/65535.;\n"
            "float width = outer ? (flakes ? 160. : 96.) : (flakes ? 32. : 28.);\n"
            "float height = outer ? (flakes ? 68. : 54.) : 20.;\n"
            "float3 phase = seed.xyz + (outer ? FarPhase : NearPhase);\n"
            "float speed = flakes ? 3.4+1.2*scale : 6.5+3.6*scale;\n"
            "phase.z -= round(speed*1024./height)*Breeze.z;\n"
            "if (flakes) {\n"
            "    float2 sway = 6.2831853*(float2(244.,293.)*Breeze.z+seed.xy);\n"
            "    phase.xy += float2(.733333*cos(sway.x),-.611111*cos(sway.y))/width;\n"
            "}\n"
            "float3 cell = frac(phase)-.5;\n"
            "float3 centre = cell*float3(width,width,height);\n"
            "float ahead = dot(centre,ViewRay);\n"
            "if (ahead<.12) return -rest;\n"
            "float edge = max(abs(cell.x),max(abs(cell.y),abs(cell.z)));\n"
            "float fade = smoothstep(.25,1.8,ahead)*(1.-smoothstep(.41,.50,edge));\n"
            "float3 right = normalize(cross(ViewRise,ViewRay));\n"
            "float px = max(.0001,ahead*Fall.z);\n"
            "float3 offset;\n"
            "if (flakes) {\n"
            "    float radius = (.007+.024*scale)*(outer ? 2. : 1.);\n"
            "    offset = (corner.x*right+corner.y*ViewRise)*max(.85*px,radius)*fade;\n"
            "} else {\n"
            "    float3 velocity = float3(Breeze.xy,-speed);\n"
            "    float3 axis = cross(velocity,ViewRay);\n"
            "    float3 side = dot(axis,axis)<.0001 ? right : normalize(axis);\n"
            "    float exposure = (.018+.016*scale)*(outer ? 1.48 : 1.);\n"
            "    float halfWidth = max(.001+.0015*scale,.46*px);\n"
            "    offset = (side*corner.x*halfWidth-velocity*Ribbon.y*exposure)*fade;\n"
            "}\n"
            "return (centre+offset)*100.-rest;\n"),-680);
        Move->OutputType=CMOT_Float3;
        Input(Move,TEXT("RoadTag"),Identity);
        Input(Move,TEXT("NearPhase"),Vector(TEXT("NearPhase"),-570));
        Input(Move,TEXT("FarPhase"),Vector(TEXT("FarPhase"),-420));
        Input(Move,TEXT("Breeze"),Vector(TEXT("Breeze"),-270));
        Input(Move,TEXT("ViewRay"),Vector(TEXT("ViewRay"),-120));
        Input(Move,TEXT("ViewRise"),Vector(TEXT("ViewRise"),30));
        Data->WorldPositionOffset.Connect(0,Move);
        auto* Soft=WeatherCustom(TEXT("Weather opacity"),TEXT(
            "float2 q = 2.*Ribbon-1.;\n"
            "float alpha;\n"
            "if (Fall.y>.5) {\n"
            "    float d = dot(q,q);\n"
            "    float3 sector = abs(float3(q.x,.5*q.x+.866025*q.y,.5*q.x-.866025*q.y));\n"
            "    float ridge = min(sector.x,min(sector.y,sector.z));\n"
            "    float branch = .53*(1.-smoothstep(.025,.17,ridge));\n"
            "    alpha = saturate(1.-smoothstep(.02,.52,d)+branch)*(1.-smoothstep(.52,1.,d));\n"
            "} else {\n"
            "    float head = smoothstep(0.,.060,Ribbon.y);\n"
            "    alpha = (1.-smoothstep(.02,1.,abs(q.x)))*head*pow(1.-saturate(Ribbon.y),1.4);\n"
            "}\n"
            "return saturate(alpha*Visibility);\n"),310);
        Soft->OutputType=CMOT_Float1;
        Input(Soft,TEXT("Visibility"),Param(TEXT("Visibility"),0,230));
        auto* Contact=Node<UMaterialExpressionDepthFade>(M,-140,410);
        Contact->InOpacity.Connect(0,Soft);
        Contact->FadeDistanceDefault=16.f;
        Data->Opacity.Connect(0,Contact);
        Data->EmissiveColor.Connect(0,Vector(TEXT("Scatter"),-1200));
        M->PostEditChange();
        return;
    }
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
    const FString Soil = TEXT(
        "// Tileable snow and damp patches. Derive the pixel footprint before\n"
        "// wrapping. Fixed integer periods keep the field continuous on recenter.\n"
        "float extent=length(fwidth(Pcm.xy))*.01;\n"
        "float2 land=frac(Pcm.xy*.00001);\n"
        "float mottling=0.;\n"
        "[unroll] for(int octave=0;octave<3;++octave){\n"
        "    uint size=octave==0?37u:(octave==1?161u:733u);\n"
        "    float filter=1.-smoothstep(.19,.85,extent*float(size)*.001);\n"
        "    float2 q=land*float(size);\n"
        "    uint2 ij=uint2(floor(q));\n"
        "    uint4 v=uint4(ij.x,ij.x+1u,ij.x,ij.x+1u)%size;\n"
        "    v+=uint4(ij.y,ij.y,ij.y+1u,ij.y+1u)%size*7283u;\n"
        "    v=(v+59u)*0x7feb352du; v^=v>>15; v*=0x846ca68bu; v^=v>>16;\n"
        "    float4 field=float4(v>>8)*(1./16777216.);\n"
        "    float2 uvn=smoothstep(0.,1.,frac(q));\n"
        "    float2 pair=lerp(field.xz,field.yw,uvn.x);\n"
        "    float weight=octave==0?.52:(octave==1?.31:.17);\n"
        "    mottling+=(lerp(pair.x,pair.y,uvn.y)-.5)*filter*weight;\n"
        "}\n");
    const FString Drops = TEXT(
        "// Active drops excite a film. A damp surface alone does not.\n"
        "float2 puddleSlope=0.;\n"
        "float footprint=length(fwidth(Pcm.xy))*.01;\n"
        "float rippleStrength=RainRate*(1.-smoothstep(.018,.085,footprint));\n"
        "if(rippleStrength>.0001){\n"
        "    [unroll] for(int j=0;j<2;++j){\n"
        "        float2 cellPos=frac(Pcm.xy*.00001)*4000.+float(j)*float2(.37,.81);\n"
        "        uint2 c=uint2(floor(cellPos))%4000u;\n"
        "        uint h=(c.x+4000u*c.y+16000000u*uint(j)+1u)*0x7feb352du;\n"
        "        h^=h>>15; h*=0x846ca68bu; h^=h>>16;\n"
        "        float3 random=float3(uint3(h,h>>10,h>>20)&1023u)/1023.;\n"
        "        float age=frac(SecondsInScene*1.81+random.z);\n"
        "        float2 delta=(frac(cellPos)-.5-(random.xy-.5)*.26)*.25;\n"
        "        float r=max(.0005,length(delta));\n"
        "        float wave=r-.008-.085*age;\n"
        "        float fade=smoothstep(0.,.12,age)*(1.-smoothstep(.4,1.,age));\n"
        "        float amplitude=fade*(1.-smoothstep(.073,.091,r))*exp2(-5200.*wave*wave);\n"
        "        puddleSlope+=amplitude*delta/r*sin(wave*228.);\n"
        "    }\n"
        "    puddleSlope*=rippleStrength;\n"
        "}\n");
    if (Style == TEXT("portrait1"))
    {
        Data->BaseColor.Connect(0, Base);
        Data->Roughness.Connect(4, Base);
    }
    else if (Style == TEXT("portrait2"))
    {
        // KWP1 packs sRGB and the surface kind. The two UV channels
        // hold the rest position in cm, independent of world origin and
        // animation. Attenuate pore and thread detail below pixel size.
        const FString Grain = TEXT(
            "float3 p=float3(Ribbon,RoadTag.x)*10.0; float kind=round(RoadTag.y);\n"
            "float skin=kind==1.0, lip=kind==2.0, eye=kind==3.0||kind==8.0;\n"
            "float hair=kind==4.0||kind==5.0, cloth=kind==7.0;\n"
            "float footprint=max(length(ddx(p)),length(ddy(p)));\n"
            "float fine=1.0-smoothstep(.16,.61,footprint);\n"
            "float mid=1.0-smoothstep(.58,2.1,footprint);\n"
            "float3 q=p*2.47; float3 cell=floor(q); float3 d=frac(q)-.5;\n"
            "float3 n=frac(cell*float3(.1031,.1030,.0973)); n+=dot(n,n.yzx+33.33);\n"
            "float3 jitter=frac((n.xxy+n.yzz)*n.zyx)-.5; d-=.36*jitter;\n"
            "float pore=fine*max(0.0,1.0-8.0*dot(d,d));\n"
            "float waves=mid*sin(dot(p,float3(.64,1.31,2.22)))*cos(dot(p,float3(-.96,2.1,.83)));\n"
            "float weave=fine*sin((p.y+p.z*.31)*10.5)*sin((p.x-p.z*1.22)*9.6);\n");
        Data->BaseColor.Connect(0,Custom(TEXT("Portrait pigment"), Grain + TEXT(
            "float3 c=lerp(Tint/12.92,pow(max((Tint+.055)/1.055,0.0),2.4),step(.04045,Tint));\n"
            "float3 blood=float3(.012,-.008,-.012)*(skin+.62*lip)*waves;\n"
            "float finish=1.0-.153*skin*pore+cloth*(.102*weave+.021*waves)+.021*hair*waves;\n"
            "return saturate(c*(finish+blood));"),-1250));
        auto* Finish=Custom(TEXT("Portrait polish"), Grain + TEXT(
            "float value=lerp(SourceFinish,.48+.21*pore+.051*waves,skin);\n"
            "value=lerp(value,.294+.042*waves,lip); value=lerp(value,.167,eye);\n"
            "value=lerp(value,.429+.064*waves,hair);\n"
            "return clamp(value+cloth*(.07*weave+.02*waves),.085,1.0);"),110);
        Input(Finish,TEXT("SourceFinish"),Base,4);
        Finish->OutputType=CMOT_Float1;
        Data->Roughness.Connect(0,Finish);
        auto* Shine=Custom(TEXT("Portrait reflection"), TEXT(
            "float kind=round(RoadTag.y);\n"
            "return kind==1.0?.34:(kind==3.0||kind==8.0?.59:(kind==7.0?.26:.44));"),380);
        Shine->OutputType=CMOT_Float1;
        Data->Specular.Connect(0,Shine);
        auto* Inlay=Custom(TEXT("Portrait jewellery"), TEXT(
            "return round(RoadTag.y)==6.0?.79:0.0;"),615);
        Inlay->OutputType=CMOT_Float1;
        Data->Metallic.Connect(0,Inlay);
        Data->Normal.Connect(0,Custom(TEXT("Portrait grain"), Grain + TEXT(
            "float2 slope=.13*skin*pore*d.yz+.022*(skin+.3*lip)*waves*float2(1.0,-.63);\n"
            "slope+=.058*cloth*float2(weave,.45*waves);\n"
            "return normalize(float3(slope,1.0));"),885));
    }
    else if (Style == TEXT("wall") || Style == TEXT("shop") || Style == TEXT("glass"))
    {
        // Ribbon holds the worker's perimeter bay and storey. The high
        // bits of its original V channel travel separately in RoadTag to
        // preserve the identity of each window through Unreal origin shifts.
        // Match src/night-windows.js unsigned sample() even for negative rows.
        const FString Grid = TEXT(
            "float3 p=Pcm*.01; float3 g=cross(ddx(p),ddy(p)); float3 n=g*rsqrt(max(.0000000001,dot(g,g)));\n"
            "bool nativeCell=RoadTag.x>=.5; bool retail=RoadTag.y>1.5;\n"
            "float2 xy=float2(abs(n.x)>abs(n.y)?p.y:p.x,p.z);\n"
            "float2 q=nativeCell?Ribbon:xy/float2(2.68,3.15);\n"
            "int2 ij=int2(floor(q)); int tag=max(0,(int)round(RoadTag.x)-1);\n"
            "uint key=(uint)((tag>>1)+1)*73856093u;\n"
            "uint2 h=uint2(key^((uint)ij.x*19349663u)^((uint)ij.y*83492791u),key^((uint)(-17)*83492791u));\n"
            "h=(h^(h>>16u))*0x7feb352du; float2 seed=(float2)((h^(h>>15u))&65535u)/65536.;\n"
            "float rnd=seed.x; float2 d=abs(frac(q)-.5); float2 pixel=fwidth(q);\n"
            "bool office=(tag&1)!=0; float4 type=frac(seed.y*float4(51.4,72.84,3.52,9.72));\n"
            "float2 aa=clamp(pixel*.52,.001,.38); float2 size=retail?float2(.44,.39):\n"
            " (office?lerp(float2(.343,.292),float2(.475,.387),type.x):lerp(float2(.26,.234),float2(.375,.319),type.y));\n"
            "float2 pane=1-smoothstep(size-aa,size+aa,d);\n"
            "float facing=step(abs(n.z),.45)*step(-.1,RoadTag.y);\n"
            "float roof=smoothstep(.9,.998,abs(n.z)); float2 lod=smoothstep(.27,1.23,pixel);\n"
            "float filtered=max(lod.x,lod.y); float2 meanPane=(size-float2(.009,0))*2;\n"
            "pane.x*=smoothstep(.003,.013+aa.x,d.x); float glazing=pane.x*pane.y*facing;\n"
            "float2 aperture=lerp(pane,meanPane,lod); float glass=aperture.x*aperture.y*facing;\n"
            "float2 surrounds=1-smoothstep(size+.028-aa,size+.028+aa,d);\n"
            "float frame=lerp(saturate(surrounds.x*surrounds.y*facing-glazing),.069*facing,filtered);\n"
            "float shade=1-.45*smoothstep(.14,.22,frac(q.y)-frac(rnd*13.93)*1.3);\n");
        // The roof membrane and drainage seams repeat over 1 km origin shifts.
        // Fade joints and fine grain independently.
        Data->BaseColor.Connect(0, Custom(TEXT("Facade"), Grid + TEXT(
            "float3 sky=lerp(float3(.038,.074,.102),float3(.178,.287,.362),.35*type.z+.65*lerp(rnd,.5,filtered));\n"
            "float lintel=smoothstep(.31,.45,frac(q.y))*facing*(1-lod.y);\n"
            "float3 wall=lerp(Tint*(.82+.095*type.z-.09*lintel),Tint*.30+.033,frame);\n"
            "float3 facade=lerp(wall,sky*lerp(shade,.855,filtered),glass)*(1-.13*Wetness);\n"
            "float2 r=p.xy; float texel=max(length(ddx(r)),length(ddy(r)));\n"
            "float2 seam=abs(frac(r/float2(5,2.5)+.5)-.5)*float2(5,2.5);\n"
            "float ridge=1-smoothstep(.012,.06+.45*texel,min(seam.x,seam.y));\n"
            "float grit=sin(6.2831853*(r.x*.67+r.y*.31))*cos(6.2831853*(r.y*.72-r.x*.43));\n"
            "float flake=(.041*grit-.17*ridge)*(1-smoothstep(.15,1.28,texel));\n"
            "float drain=sin(6.2831853*(.04*r.x+.07*r.y))*.55+cos(6.2831853*r.x*.13)*.45;\n"
            "drain*=1-smoothstep(1.,5.,texel);\n"
            "float3 deck=Tint*(.83+flake+.074*drain)*(1-Wetness*(.265-.11*drain));\n"
            "deck=lerp(deck,float3(.79,.835,.894),saturate(SnowCover*(.9+.12*drain)));\n"
            "return lerp(facade,deck,roof);"), -610));
        auto* Finish=Custom(TEXT("Facade finish"), Grid + TEXT(
            "float coating=lerp(.79,.4,Wetness); float paneGloss=lerp(.21,.095,Wetness);\n"
            "float f=lerp(coating,paneGloss,glass);\n"
            "return lerp(f,lerp(coating,.94,SnowCover),roof);"), 130);
        Finish->OutputType=CMOT_Float1;
        Data->Roughness.Connect(0,Finish);
        // For a distant pane, integrate its projected area with the same
        // occupancy rate. The nearby grid still uses the web sample per cell.
        auto* Windows=Custom(TEXT("Evening windows"), Grid + TEXT(
            "float rate=retail?RetailRate:(office?OfficeRate:HomeBase+HomeSpread*seed.y);\n"
            "float lit=1-step(rate,rnd);\n"
            "float3 warm=lerp(float3(1,.395,.153),float3(.98,.745,.524),frac(rnd*11));\n"
            "float3 lamp=(office&&!retail)?lerp(warm,float3(.63,.799,1),.42+.4*type.w):warm;\n"
            "float3 close=lamp*glazing*lit*shade*(.23+.912*frac(rnd*33.71));\n"
            "float3 mean=(office&&!retail)?float3(.77,.712,.748):float3(.99,.57,.339);\n"
            "uint floorKey=key^((uint)ij.y*83492791u); floorKey=(floorKey^(floorKey>>16u))*0x7feb352du;\n"
            "float floorShade=((floorKey^(floorKey>>15u))&65535u)/65536.;\n"
            "float light=lerp(.084+.582*floorShade,.375,lod.y);\n"
            "float3 farLight=mean*glass*saturate(rate)*light;\n"
            "return lerp(close,farLight,filtered)*NightAmount;"), -290);
        Input(Windows,TEXT("HomeBase"),Param(TEXT("HomeBase"),.36f,2080));
        Input(Windows,TEXT("HomeSpread"),Param(TEXT("HomeSpread"),0,2260));
        Input(Windows,TEXT("OfficeRate"),Param(TEXT("OfficeRate"),.36f,2440));
        Input(Windows,TEXT("RetailRate"),Param(TEXT("RetailRate"),.36f,2620));
        Data->EmissiveColor.Connect(0,Windows);
    }
    else if (Style == TEXT("road"))
    {
        Data->BaseColor.Connect(0, Custom(TEXT("Lane and crossing paint"), Soil + TEXT(
            "float2 uv=Ribbon; float tag=RoadTag.x; float3 c=Tint*.85;\n"
            "float aa=clamp(fwidth(uv.x),.004,1.2);\n"
            "if(tag>9.5){ float bits=floor(tag+.5); float h=max(.1,floor(bits/16)*.1);\n"
            "float x=uv.x*5; float a=abs(x); float j=smoothstep(.22,.63,RoadTag.y);\n"
            "bool one=fmod(bits,2)>.5 || floor(fmod(bits,8)/2)==2;\n"
            "float side=max(2.2,h-.5); float span=one?side*2:side;\n"
            "float k=floor((tag-bits)*32+.5); if(k<.5||k>11.5) k=max(1.,floor(span/3.15+.35));\n"
            "float pitch=span/k; float at=one?x+side:a;\n"
            "float d=abs(frac(at/pitch+.5)-.5)*pitch; float w=5*aa;\n"
            "float inner=step(.5*pitch,at)*step(at,span-.5*pitch)*step(.48,frac(uv.y*.65));\n"
            "float edge=1-smoothstep(.07-w,.07+w,abs(a-h+.32));\n"
            "float white=max(edge,inner*(1-smoothstep(.07-w,.07+w,d)));\n"
            "float yellow=one?0:1-smoothstep(.095-w,.095+w,a); j*=saturate(.14/w);\n"
            "c=lerp(Tint*.75,float3(.69,.69,.65),j*white); c=lerp(c,float3(.81,.5,.05),yellow*j); }\n"
            "else if(abs(tag-2)<.01){float h=fmod(RoadTag.y,32);\n"
            "float z=abs(frac(abs(uv.x)/.96+.5*floor((h-.275)/.48))-.5);\n"
            "float mark=(1-smoothstep(.24-aa,.24+aa,z))*step(uv.y,3.6);\n"
            "if(RoadTag.y>=64 && (uv.x>.24||RoadTag.y>=96))mark=max(mark,1-smoothstep(.20,.27,abs(uv.y-5.285)));\n"
            "c=lerp(c,float3(.68,.68,.65),mark*step(abs(uv.x),h-.5));}\n"
            "float xroad=uv.x*5.; float lane=floor(xroad/3.2+.5)*3.2;\n"
            "float laneDist=abs(abs(xroad-lane)-.79);\n"
            "float track=(1-smoothstep(.08,.33+fwidth(xroad),laneDist))*step(9.5,tag);\n"
            "float patch=.93+.3*mottling;\n"
            "float snow=saturate(SnowCover*patch*(.77-.52*track));\n"
            "return lerp(c*(1.-.36*Wetness),float3(.76,.81,.86),snow);"), -620));
        auto* Film = Custom(TEXT("Rain film"), Soil + Drops + TEXT(
            "float2 p=Pcm.xy*.01; float d=length(fwidth(p));\n"
            "float pool=smoothstep(.055,.24,mottling);\n"
            "float cover=Wetness*(.72+.28*pool*(1.-smoothstep(.15,1.4,d)));\n"
            "return lerp(lerp(.84,.12,cover)+.13*pool*length(puddleSlope),.92,SnowCover);"), 180);
        Input(Film,TEXT("RainRate"),Param(TEXT("RainRate"),0,2110));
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
        Data->BaseColor.Connect(0, Custom(TEXT("Alluvial bank"), Bank + Soil + TEXT(
            "float2 p=float2(Pcm.y,-Pcm.x)*.01; float px=length(fwidth(p));\n"
            "float close=1-smoothstep(.08,.46,px); float gravel=1-smoothstep(.01,.084,px);\n"
            "float band=edge*smoothstep(-.38,-.12,Ribbon.x);\n"
            "float speckle=frac(52.982*frac(dot(floor(p*20),float2(.06711,.00583))))-.5;\n"
            "float grain=.21*speckle*gravel+.063*sin(p.x*3.6+sin(p.y*4.1))*cos(p.y*2.1)*close;\n"
            "float3 sediment=lerp(Tint,float3(.24,.203,.154),band*.57);\n"
            "float damp=max(wet,.72*Wetness); float3 dry=sediment*(1+grain*band+.28*mottling)*(1-.39*damp);\n"
            "return lerp(dry,float3(.81,.85,.91),saturate(SnowCover*(1.-wet)*(.87+.36*mottling)));"), -620));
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
        auto* Ripples = Custom(TEXT("Moving ripple normal"), Stream + Drops + TEXT(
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
            "slope+=.12*float2(-puddleSlope.y,puddleSlope.x);\n"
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
        Input(Ripples,TEXT("RainRate"),Param(TEXT("RainRate"),0,2110));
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
