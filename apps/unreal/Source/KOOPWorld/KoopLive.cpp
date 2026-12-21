#include "KoopGameMode.h"
#include "KoopFrame.h"
#include "KoopRoad.h"

#include "Async/Async.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/GameViewportClient.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/Pawn.h"
#include "HAL/FileManager.h"
#include "InputCoreTypes.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "UnrealClient.h"

// A developer second view. The normal game, editor bake and packaged build
// never start a process or listen on a port. The link is disabled in Shipping.
namespace KoopLiveInternal
{
using FJsonLink = TSharedPtr<FJsonObject>;
using FTileData = TPair<KoopLive::Surface, FProcMeshSection>;
const TCHAR* const LiveSurfaces[] = { TEXT("terrain"), TEXT("water"), TEXT("road"), TEXT("wall"),
    TEXT("glass"), TEXT("shop"), TEXT("det"), TEXT("prop") };
static_assert(UE_ARRAY_COUNT(LiveSurfaces) == int32(KoopLive::Surface::Count));

FVector LivePoint(const KoopLive::Position& P) { return FVector(P.X, P.Y, P.Z); }
FVector FrameOffset(FIntPoint Key, FIntPoint Centre)
{
    return FVector((double(Centre.Y)-Key.Y)*100000., (double(Key.X)-Centre.X)*100000., 0);
}
FString RegionName(const FString& Root, FIntPoint Key)
{
    return FPaths::Combine(Root, TEXT("Regions"), FString::Printf(TEXT("%d_%d"), Key.X, Key.Y));
}
struct FPendingRegion
{
    FIntPoint Key;
    TArray<FTileData> Data;
    FString Decorations;
};
using FIncoming = TSharedPtr<FPendingRegion, ESPMode::ThreadSafe>;

// Only POD geometry here. Create and register UObjects on the game thread.
FIncoming ReadRegion(const FString& Base, FIntPoint Key)
{
    TArray<uint8> Data;
    KoopLive::Tile Record;
    if (!FFileHelper::LoadFileToArray(Data, *(Base + TEXT(".kwr"))) ||
        !Record.Open(Data.GetData(), Data.Num(), Key.X, Key.Y)) return {};
    FIncoming Result = MakeShared<FPendingRegion, ESPMode::ThreadSafe>();
    Result->Key = Key;
    if (FPaths::FileExists(Base + TEXT(".json")))
        FFileHelper::LoadFileToString(Result->Decorations, *(Base + TEXT(".json")));
    Record.Each([&](KoopLive::Surface Type, const KoopGeometry::View& Mesh)
    {
        auto& Pair = Result->Data.Emplace_GetRef(Type, FProcMeshSection{});
        FProcMeshSection& Section = Pair.Value;
        Section.bEnableCollision = false;
        Section.bSectionVisible = true;
        Section.ProcVertexBuffer.SetNum(Mesh.Vertices);
        Section.ProcIndexBuffer.SetNumUninitialized(Mesh.Indices);
        for (uint32 I = 0; I < Mesh.Vertices; ++I)
        {
            const auto Source = Mesh.At(I);
            FProcMeshVertex& V = Section.ProcVertexBuffer[I];
            V.Position = FVector(Source.P[0], Source.P[1], Source.P[2]);
            V.Normal = FVector(Source.N[0], Source.N[1], Source.N[2]).GetSafeNormal();
            if (V.Normal.IsNearlyZero()) V.Normal = FVector::UpVector;
            FVector Tangent, Bitangent;
            V.Normal.FindBestAxisVectors(Tangent, Bitangent);
            V.Tangent = FProcMeshTangent(Tangent, false);
            V.UV0 = FVector2D(Source.UV[0], Source.UV[1]);
            V.UV1 = FVector2D(Source.Tags[0], Source.Tags[1]);
            V.Color = FLinearColor(Source.Colour[0],Source.Colour[1],Source.Colour[2],Source.Colour[3]).ToFColor(false);
            if (Type==KoopLive::Surface::Road)
            {
                const KoopRoad::Survey Lane(Source);
                V.Color = FLinearColor(Lane.R,Lane.G,Lane.B,1.f).ToFColor(false);
                V.UV2 = FVector2D(Lane.LineX,Lane.LineY);
                V.UV3 = FVector2D(Lane.MarkX,Lane.MarkY);
            }
            Section.SectionLocalBox += V.Position;
        }
        for (uint32 I = 0; I < Mesh.Indices; ++I) Section.ProcIndexBuffer[I] = Mesh.Index(I);
    });
    return Result;
}

struct FLoadedRegion
{
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> Props;
    void Move(const FVector& By)
    {
        if (Mesh.IsValid()) Mesh->SetWorldLocation(By);
        for (auto& Batch : Props) if (Batch.IsValid()) Batch->SetWorldLocation(By);
    }
    void Dispose()
    {
        if (Mesh.IsValid()) Mesh->DestroyComponent();
        for (auto& Batch : Props) if (Batch.IsValid()) Batch->DestroyComponent();
    }
};

bool JsonVector(const FJsonLink& Obj, const TCHAR* Name, FVector& Output)
{
    const TArray<TSharedPtr<FJsonValue>>* Values = nullptr;
    if (!Obj.IsValid() || !Obj->TryGetArrayField(Name,Values) || Values->Num() != 3) return false;
    double A[3];
    for (int32 I=0; I<3; ++I)
        if (!(*Values)[I]->TryGetNumber(A[I]) || !FMath::IsFinite(A[I])) return false;
    Output = FVector(A[0],A[1],A[2]);
    return true;
}
}

using namespace KoopLiveInternal;

struct FKoopLiveView
{
    FString Folder;
    FIntPoint Centre = FIntPoint::ZeroValue;
    TMap<FIntPoint,FLoadedRegion> Loaded;
    TMap<FString,FJsonLink> Catalog;
    TMap<FString,TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>>> Actors;
    TMap<int32,TWeakObjectPtr<UMaterialInstanceDynamic>> Materials;
    TArray<TWeakObjectPtr<UMaterialInstanceDynamic>> Lamps;
    TArray<TWeakObjectPtr<UPointLightComponent>> Bulbs;
    TWeakObjectPtr<UProceduralMeshComponent> Room;
    TFuture<FIncoming> Furniture;
    uint32 RoomSerial = 0;
    float Night = 0, Wet = 0, Snow = 0;
    bool bInspect = false, bInside = false, bBaseOnly = false;
    TFuture<FIncoming> Reading;
    FIncoming Upload;
    int32 Section = 0, Radius = 1;
    uint32 LookX = 0, LookY = 0;
    float FractionX = 0, FractionY = 0;
    uint32 Session = 0, Sequence = 0, Last = 0, Mask = 0;
    double ScanAt = 0, KeyAt = 0, Seen = 0;

    void ClearRoom()
    {
        if (Room.IsValid()) Room->DestroyComponent();
        Room.Reset();
        for (const auto& Bulb : Bulbs) if (Bulb.IsValid()) Bulb->DestroyComponent();
        Bulbs.Empty();
        Furniture = TFuture<FIncoming>();
        RoomSerial = 0;
    }
    void Remove()
    {
        ClearRoom();
        for (auto& Pair : Loaded) Pair.Value.Dispose();
        Loaded.Empty();
        for (auto& Pair : Actors)
            for (auto& Batch : Pair.Value) if (Batch.IsValid()) Batch->DestroyComponent();
        Actors.Empty();
        Materials.Empty();
        Lamps.Empty();
        Reading = TFuture<FIncoming>();
        Upload.Reset();
        ScanAt = 0;
        bInside = false;
    }
    void Controls(AKoopController* Owner, double Now, bool bRelease)
    {
        if (!Session || bInspect) return;
        static const FKey Keys[] = { EKeys::W, EKeys::A, EKeys::S, EKeys::D, EKeys::LeftShift,
            EKeys::SpaceBar, EKeys::LeftControl, EKeys::F, EKeys::G, EKeys::E };
        uint32 Bits = 0;
        if (!bRelease) for (int32 I = 0; I < int32(UE_ARRAY_COUNT(Keys)); ++I)
            if (Owner->IsInputKeyDown(Keys[I])) Bits |= 1u << I;
        float X = 0, Y = 0;
        if (!bRelease) Owner->GetInputMouseDelta(X,Y);
        FractionX += X;
        FractionY -= Y;
        const int32 DX = FMath::TruncToInt(FractionX), DY = FMath::TruncToInt(FractionY);
        if (!DX && !DY && Bits == Mask && (Now < KeyAt || bRelease)) return;
        FractionX -= DX;
        FractionY -= DY;
        LookX += uint32(DX);
        LookY += uint32(DY);
        const KoopLive::Input Message = {{'K','W','I','2'},Session,++Sequence,Bits,LookX,LookY};
        TArray<uint8> Bytes;
        Bytes.Append(reinterpret_cast<const uint8*>(&Message),sizeof(Message));
        const FString File = FPaths::Combine(Folder,TEXT("Keys.kwi"));
        const FString Temp = File + TEXT(".partial");
        if (FFileHelper::SaveArrayToFile(Bytes,*Temp) && IFileManager::Get().Move(*File,*Temp,true))
        { Mask = Bits; KeyAt = Now + .10; }
    }
    UMaterialInstanceDynamic* Surface(AKoopController* Owner, KoopLive::Surface Kind)
    {
        const int32 Id = int32(Kind);
        auto& Weak = Materials.FindOrAdd(Id);
        if (!Weak.IsValid())
        {
            const FString Name = FString::Printf(TEXT("M_V4_%s_Front"), LiveSurfaces[Id]);
            const FString Path = TEXT("/Game/KOOP/Generated/V4/") + Name + TEXT(".") + Name;
            auto* Base = LoadObject<UMaterialInterface>(nullptr,*Path);
            if (Base)
            {
                Weak = UMaterialInstanceDynamic::Create(Base,Owner);
                if (Weak.IsValid()) ApplyWeather(Weak.Get());
            }
        }
        return Weak.Get();
    }
    void ApplyWeather(UMaterialInstanceDynamic* Mat) const
    {
        Mat->SetScalarParameterValue(TEXT("Night"),Night);
        Mat->SetScalarParameterValue(TEXT("Wetness"),Wet);
        Mat->SetScalarParameterValue(TEXT("SnowCover"),Snow);
    }
    void Weather(float InNight, float InWet, float InSnow)
    {
        if (FMath::IsNearlyEqual(Night,InNight) && FMath::IsNearlyEqual(Wet,InWet) &&
            FMath::IsNearlyEqual(Snow,InSnow)) return;
        const bool bNightChanged = !FMath::IsNearlyEqual(Night,InNight);
        Night = InNight;
        Wet = InWet;
        Snow = InSnow;
        for (auto& Pair : Materials) if (Pair.Value.IsValid()) ApplyWeather(Pair.Value.Get());
        for (int32 I = Lamps.Num()-1; I >= 0; --I)
            if (!Lamps[I].IsValid()) Lamps.RemoveAtSwap(I);
            else if (bNightChanged) Lamps[I]->SetScalarParameterValue(TEXT("Night"),Night);
    }
    bool Near(FIntPoint P) const
    {
        return FMath::Abs(int64(P.X)-Centre.X) <= Radius && FMath::Abs(int64(P.Y)-Centre.Y) <= Radius;
    }
    void AttachProps(AKoopController* Owner, FLoadedRegion& Destination, const FString& Text, FVector Offset);
    void Animate(AKoopController* Owner, const KoopLive::Packet& Packet);
    void Interior(AKoopController* Owner, const KoopLive::Packet& Packet)
    {
        const auto& State = Packet.Room;
        if (State.Serial != RoomSerial)
        {
            ClearRoom();
            bInside = State.Serial != 0;
            for (auto& Entry : Loaded)
            {
                if (Entry.Value.Mesh.IsValid()) Entry.Value.Mesh->SetVisibility(!bInside);
                for (auto& Prop : Entry.Value.Props) if (Prop.IsValid()) Prop->SetVisibility(!bInside);
            }
            if (!bInside) return;
            RoomSerial = State.Serial;
            const FString Path = FPaths::Combine(Folder,FString::Printf(TEXT("Room_%u"),RoomSerial));
            const auto Tile = Centre;
            Furniture = Async(EAsyncExecution::ThreadPool,[Path,Tile]() { return ReadRegion(Path,Tile); });
        }
        while (uint32(Bulbs.Num()) > State.Count)
        {
            auto Light = Bulbs.Pop();
            if (Light.IsValid()) Light->DestroyComponent();
        }
        for (uint32 I=0; I<State.Count; ++I)
        {
            if (uint32(Bulbs.Num()) <= I) Bulbs.AddDefaulted();
            auto* Light = Bulbs[I].Get();
            if (!Light)
            {
                Light = NewObject<UPointLightComponent>(Owner);
                Owner->AddInstanceComponent(Light);
                Light->SetMobility(EComponentMobility::Movable);
                Light->SetCastShadows(false);
                Light->SetIntensityUnits(ELightUnits::Candelas);
                Light->RegisterComponent();
                Bulbs[I] = Light;
            }
            const auto Source = Packet.Light(I);
            Light->SetWorldLocation(LivePoint(Source.At));
            Light->SetLightColor(FLinearColor(Source.Colour.X,Source.Colour.Y,Source.Colour.Z));
            Light->SetAttenuationRadius(Source.Radius);
            Light->SetIntensity(Source.Intensity);
        }
    }
    void Stream(AKoopController* Owner, double Now)
    {
        if (bInside)
        {
            if (!Furniture.IsValid() || !Furniture.IsReady()) return;
            const auto Data = Furniture.Get();
            Furniture = TFuture<FIncoming>();
            if (!Data || Data->Key != Centre || Data->Data.Num() != 1 ||
                Data->Data[0].Key != KoopLive::Surface::Model)
            {
                UE_LOG(LogTemp,Warning,TEXT("KOOP_LINK discarded invalid room"));
                return;
            }
            auto* Mesh = NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Mesh);
            Mesh->SetMobility(EComponentMobility::Movable);
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->SetCanEverAffectNavigation(false);
            Mesh->SetMaterial(0,Surface(Owner,KoopLive::Surface::Model));
            Mesh->SetProcMeshSection(0,Data->Data[0].Value);
            Mesh->RegisterComponent();
            Room = Mesh;
            return;
        }
        if (Reading.IsValid() && Reading.IsReady())
        {
            Upload = Reading.Get();
            Reading = TFuture<FIncoming>();
            Section = 0;
        }
        if (Upload && !Near(Upload->Key)) Upload.Reset();
        if (Upload)
        {
            const auto Key = Upload->Key;
            const FVector Offset = FrameOffset(Key,Centre);
            auto& Entry = Loaded.FindOrAdd(Key);
            if (!Entry.Mesh.IsValid())
            {
                auto* Mesh = NewObject<UProceduralMeshComponent>(Owner);
                Owner->AddInstanceComponent(Mesh);
                Mesh->SetMobility(EComponentMobility::Movable);
                Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
                Mesh->SetCanEverAffectNavigation(false);
                Mesh->SetWorldLocation(Offset);
                Mesh->RegisterComponent();
                Entry.Mesh = Mesh;
            }
            // Bound game-thread work. Neighbouring tiles are ready before
            // most crossings. The original game is the sole collision owner.
            const double Until = FPlatformTime::Seconds() + .002;
            do
            {
                auto& Pair = Upload->Data[Section];
                Entry.Mesh->SetMaterial(Section,Surface(Owner,Pair.Key));
                Entry.Mesh->SetProcMeshSection(Section,Pair.Value);
                ++Section;
            } while (Section < Upload->Data.Num() && FPlatformTime::Seconds() < Until);
            if (Section < Upload->Data.Num()) return;
            AttachProps(Owner,Entry,Upload->Decorations,Offset);
            Upload.Reset();
        }
        if (Reading.IsValid() || Now < ScanAt) return;
        ScanAt = Now + .12;
        // Scan only complete tiles, nearest first. No disk probes for cells
        // that have not been built yet, even at long view distances.
        TArray<FString> Files;
        IFileManager::Get().FindFiles(Files,*FPaths::Combine(Folder,TEXT("Regions"),TEXT("*.kwr")),true,false);
        int64 Closest = MAX_int64;
        FIntPoint P = Centre;
        for (const auto& File : Files)
        {
            FString East, South;
            if (!FPaths::GetBaseFilename(File).Split(TEXT("_"),&East,&South)) continue;
            FIntPoint Candidate;
            if (!LexTryParseString(Candidate.X,*East) || !LexTryParseString(Candidate.Y,*South) ||
                !Near(Candidate) || Loaded.Contains(Candidate)) continue;
            const FIntPoint D = Candidate - Centre;
            const int64 Distance = int64(D.X)*D.X + int64(D.Y)*D.Y;
            if (Distance < Closest) { Closest = Distance; P = Candidate; }
        }
        if (Closest != MAX_int64)
        {
            const auto Path = RegionName(Folder,P);
            Reading = Async(EAsyncExecution::ThreadPool,[Path,P]() { return ReadRegion(Path,P); });
        }
    }
};

namespace KoopLiveInternal
{
using FInstanceList = TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>>;
// Resolve model IDs through the local editor bake only. No path originates
// in a frame or placement. Reject an incomplete tier as a single unit.
FInstanceList LiveBatches(AKoopController* Owner, FKoopLiveView& View, const FJsonLink& Group, const FVector& Offset)
{
    FInstanceList Result;
    if (!Group) return Result;
    for (const auto& Value : Group->GetArrayField(TEXT("variants")))
    {
        const auto Variant = Value->AsObject();
        if (View.bBaseOnly && Variant->GetStringField(TEXT("tier")) != TEXT("base")) continue;
        TArray<UStaticMesh*> Meshes;
        if (Variant->HasField(TEXT("package")))
        {
            const FString Package = Variant->GetStringField(TEXT("package"));
            if (!Package.StartsWith(TEXT("/Game/KOOP/Art/"))) continue;
            auto* Mesh = LoadObject<UStaticMesh>(nullptr,*(Package + TEXT(".") + FPaths::GetCleanFilename(Package)));
            FVector Low, High;
            if (!Mesh || !JsonVector(Variant,TEXT("min"),Low) || !JsonVector(Variant,TEXT("max"),High) ||
                !Mesh->GetBoundingBox().Min.Equals(Low,.2) || !Mesh->GetBoundingBox().Max.Equals(High,.2)) continue;
            Meshes.Add(Mesh);
        }
        else
        {
            const auto& Parts = Variant->GetArrayField(TEXT("parts"));
            for (const auto& Part : Parts)
            {
                const FString Name = Part->AsObject()->GetStringField(TEXT("name"));
                const FString Path = TEXT("/Game/KOOP/Generated/V4/") + Name + TEXT(".") + Name;
                auto* Mesh = LoadObject<UStaticMesh>(nullptr,*Path);
                if (!Mesh) break;
                Meshes.Add(Mesh);
            }
            if (Meshes.IsEmpty() || Meshes.Num() != Parts.Num()) continue;
        }
        const auto& Parts = Variant->GetArrayField(TEXT("parts"));
        for (int32 I = 0; I < Meshes.Num(); ++I)
        {
            UStaticMesh* Mesh = Meshes[I];
            auto* Batch = NewObject<UInstancedStaticMeshComponent>(Owner);
            Owner->AddInstanceComponent(Batch);
            Batch->SetMobility(EComponentMobility::Movable);
            Batch->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Batch->SetCanEverAffectNavigation(false);
            Batch->SetStaticMesh(Mesh);
            if (Parts.IsValidIndex(I) && Mesh->GetMaterial(0))
            {
                const auto Part = Parts[I]->AsObject();
                auto* Mat = UMaterialInstanceDynamic::Create(Mesh->GetMaterial(0),Owner);
                Mat->SetScalarParameterValue(TEXT("SurfaceRoughness"),Part->GetNumberField(TEXT("roughness")));
                Mat->SetScalarParameterValue(TEXT("SurfaceMetal"),Part->GetNumberField(TEXT("metal")));
                Mat->SetScalarParameterValue(TEXT("SurfaceSpecular"),Part->GetNumberField(TEXT("specular")));
                if (Part->HasField(TEXT("maps")))
                {
                    Mat->SetScalarParameterValue(TEXT("NormalScale"),Part->GetNumberField(TEXT("normalScale")));
                    Mat->SetScalarParameterValue(TEXT("Occlusion"),Part->GetNumberField(TEXT("occlusion")));
                }
                FVector Glow;
                if (JsonVector(Part,TEXT("emission"),Glow) && !Glow.IsNearlyZero())
                {
                    Mat->SetScalarParameterValue(TEXT("LensR"),Glow.X);
                    Mat->SetScalarParameterValue(TEXT("LensG"),Glow.Y);
                    Mat->SetScalarParameterValue(TEXT("LensB"),Glow.Z);
                    Mat->SetScalarParameterValue(TEXT("Night"),View.Night);
                    View.Lamps.Emplace(Mat);
                }
                Batch->SetMaterial(0,Mat);
            }
            Batch->SetWorldLocation(Offset);
            Batch->RegisterComponent();
            Result.Add(Batch);
        }
        break;
    }
    return Result;
}
}

void FKoopLiveView::AttachProps(AKoopController* Owner, FLoadedRegion& Destination, const FString& Text, FVector Offset)
{
    FJsonLink Doc;
    const FJsonLink* Layout = nullptr;
    const TArray<TSharedPtr<FJsonValue>>* Items = nullptr;
    if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text),Doc) || !Doc ||
        !Doc->TryGetObjectField(TEXT("layout"),Layout) || !Layout->IsValid() ||
        !(*Layout)->TryGetArrayField(TEXT("instances"),Items)) return;
    TMap<FString,TArray<FTransform>> ByAsset;
    for (const auto& Item : *Items)
    {
        if (Item->Type != EJson::Object) continue;
        const auto Row = Item->AsObject();
        FString ID;
        double Angle;
        FVector Location, Scale;
        if (!Row->TryGetStringField(TEXT("asset"),ID) || !Catalog.Contains(ID) ||
            !Row->TryGetNumberField(TEXT("yaw"),Angle) || !FMath::IsFinite(Angle) ||
            !JsonVector(Row,TEXT("location"),Location) || !JsonVector(Row,TEXT("scale"),Scale) ||
            Scale.GetMin() <= 0) continue;
        ByAsset.FindOrAdd(ID).Emplace(FRotator(0,Angle,0),Location,Scale);
    }
    for (const auto& Pair : ByAsset)
    {
        auto Batches = LiveBatches(Owner,*this,Catalog.FindRef(Pair.Key),Offset);
        for (auto& B : Batches) if (B.IsValid()) B->AddInstances(Pair.Value,false,false,false);
        Destination.Props.Append(Batches);
    }
}

void FKoopLiveView::Animate(AKoopController* Owner, const KoopLive::Packet& Packet)
{
    TMap<FString,TArray<FTransform>> Poses;
    auto Add = [&](const FString& ID, const KoopLive::Position& P, float Angle, float Scale,
                   float Pitch = 0.f, float Roll = 0.f)
    {
        if (!Catalog.Contains(ID)) return;
        Poses.FindOrAdd(ID).Emplace(FRotator(Pitch,Angle,Roll),LivePoint(P),FVector(Scale));
    };
    const auto& F = Packet.State;
    if (F.Mode == 2)
    {
        const auto R = KoopLive::DrivenMesh(F);
        Add(FString(TEXT("fleet/")) + UTF8_TO_TCHAR(F.Model),F.Player,R.Yaw,1,R.Pitch,R.Roll);
    }
    else
        Add(FString(TEXT("crowd/")) + UTF8_TO_TCHAR(F.Model),F.Player,F.Yaw,1);
    for (uint32 I = 0; I < F.Count; ++I)
    {
        const auto A = Packet.At(I);
        const FString Key = FString(A.Type == 1 ? TEXT("crowd/") : TEXT("traffic/")) + UTF8_TO_TCHAR(A.Model);
        Add(Key,A.At,A.Yaw,A.Scale);
    }
    for (auto& Pair : Actors) if (!Poses.Contains(Pair.Key))
        for (auto& B : Pair.Value) if (B.IsValid() && B->GetInstanceCount()) B->ClearInstances();
    for (auto& Pair : Poses)
    {
        auto& Batches = Actors.FindOrAdd(Pair.Key);
        if (Batches.IsEmpty()) Batches = LiveBatches(Owner,*this,Catalog.FindRef(Pair.Key),FVector::ZeroVector);
        for (auto& B : Batches) if (B.IsValid())
        {
            if (B->GetInstanceCount() == Pair.Value.Num())
                B->BatchUpdateInstancesTransforms(0,Pair.Value,false,true,true);
            else
            {
                B->ClearInstances();
                B->AddInstances(Pair.Value,false,false,false);
            }
        }
    }
}

bool AKoopController::LinkLocalGame()
{
#if !UE_BUILD_SHIPPING
    if (!FParse::Param(FCommandLine::Get(),TEXT("KoopLink"))) return false;
    const FString Root = FPlatformMisc::GetEnvironmentVariable(TEXT("KOOP_LINK"));
    const FString Path = FPaths::Combine(FPaths::ProjectContentDir(),TEXT("KOOP/Runtime/World.json"));
    FString Text;
    if (Root.IsEmpty() || FPaths::IsRelative(Root) || !FPaths::DirectoryExists(Root) ||
        !FFileHelper::LoadFileToString(Text,*Path) ||
        !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text),Document) || !Document ||
        Document->GetIntegerField(TEXT("schema")) != 1 ||
        Document->GetStringField(TEXT("world")) != TEXT("seoulworld-rpg") ||
        Document->GetStringField(TEXT("unit")) != TEXT("cm"))
    {
        UE_LOG(LogTemp, Error, TEXT("KOOP_LINK requires a local session and a completed editor bake"));
        FPlatformMisc::RequestExitWithStatus(false,2);
        return true;
    }
    Live = MakeShared<FKoopLiveView>();
    Live->Folder = Root;
    Live->bInspect = FParse::Param(FCommandLine::Get(),TEXT("KoopInspect"));
    Live->bBaseOnly = FParse::Param(FCommandLine::Get(),TEXT("KoopBase"));
    const FString RadiusText = FPlatformMisc::GetEnvironmentVariable(TEXT("KOOP_RADIUS"));
    if (!RadiusText.IsEmpty() && (!LexTryParseString(Live->Radius,*RadiusText) ||
        Live->Radius < 0 || Live->Radius > 1000)) Live->Radius = 1;
    for (const auto& V : Document->GetArrayField(TEXT("groups")))
    {
        const auto G = V->AsObject();
        if (G->GetStringField(TEXT("category")) != TEXT("map"))
            Live->Catalog.Add(G->GetStringField(TEXT("id")),G);
    }
    if (!Live->Catalog.Contains(TEXT("crowd/kr-youth-m_16")) || !Live->Catalog.Contains(TEXT("fleet/sedan_c")))
    {
        UE_LOG(LogTemp,Error,TEXT("KOOP_LINK needs the --world actor pack. Stage and bake it before launch."));
        FPlatformMisc::RequestExitWithStatus(false,2);
        return true;
    }
    SetupLighting();
    if (!Live->bInspect)
    {
        SetIgnoreLookInput(true);
        SetIgnoreMoveInput(true);
    }
    SetInputMode(FInputModeGameOnly());
    bShowMouseCursor = false;
    UE_LOG(LogTemp,Display,TEXT("KOOP_LINK waiting for the local session"));
    return true;
#else
    return false;
#endif
}

void AKoopController::DisconnectLocalGame()
{
    if (!Live) return;
    Live->Controls(this,FPlatformTime::Seconds(),true);
    Live->Remove();
    Live.Reset();
}

void AKoopController::TickLocalGame()
{
    const double Now = FPlatformTime::Seconds();
    auto& L = *Live;
    if (!GetPawn())
    {
        L.Controls(this,Now,true);
        return;
    }
    if (L.bInspect && L.Last)
    {
        L.Stream(this,Now);
        return;
    }
    const FString File = FPaths::Combine(L.Folder,TEXT("Latest.kwf"));
    TArray<uint8> Bytes;
    KoopLive::Packet Packet;
    if (FPaths::FileExists(File) && FFileHelper::LoadFileToArray(Bytes,*File) && Packet.Open(Bytes.GetData(),Bytes.Num()))
    {
        const auto& F = Packet.State;
        if (F.Session != L.Session)
        {
            L.Remove();
            L.Session = F.Session;
            L.Sequence = L.Last = 0;
            L.LookX = L.LookY = L.Mask = 0;
            L.FractionX = L.FractionY = 0;
        }
        if (F.Serial > L.Last && F.East > -1000 && F.East < 1000 && F.South > -1000 && F.South < 1000)
        {
            L.Seen = Now;
            L.Last = F.Serial;
            const FIntPoint Centre(F.East,F.South);
            if (L.Centre != Centre)
            {
                L.Centre = Centre;
                L.ScanAt = 0;
                for (auto It=L.Loaded.CreateIterator(); It; ++It)
                    if (L.Near(It.Key())) It.Value().Move(FrameOffset(It.Key(),Centre));
                    else { It.Value().Dispose(); It.RemoveCurrent(); }
            }
            APawn* Pawn = GetPawn();
            if (Pawn)
            {
                const auto& V = F.View;
                const FRotator R = FRotationMatrix::MakeFromXZ(LivePoint(V.Ahead),LivePoint(V.Up)).Rotator();
                Pawn->SetActorEnableCollision(false);
                Pawn->SetActorLocationAndRotation(LivePoint(V.Eye),R,false,nullptr,ETeleportType::TeleportPhysics);
                SetControlRotation(R);
                int32 Width = 0, Height = 0;
                GetViewportSize(Width,Height);
                const float Aspect = Width > 0 && Height > 0 ? float(Width)/Height : V.Aspect;
                FOV(FMath::RadiansToDegrees(2.f*FMath::Atan(Aspect*FMath::Tan(FMath::DegreesToRadians(.5f*V.VerticalFov)))));
            }
            const float Daylight = FMath::SmoothStep(-6.f,7.f,F.Altitude);
            Sun->SetWorldRotation(FRotator(-F.Altitude,F.Azimuth+180.,0));
            Sun->SetIntensity(8.f * FMath::SmoothStep(-2.f,12.f,F.Altitude) * (1.f-.65f*F.Cloud));
            Sun->SetLightColor(FLinearColor::LerpUsingHSV(FLinearColor(1.f,.42f,.18f),
                FLinearColor(1.f,.93f,.78f),FMath::SmoothStep(0.f,15.f,F.Altitude)));
            Moon->SetWorldRotation(FRotator(-F.MoonAltitude,F.MoonAzimuth+180.,0));
            Moon->SetIntensity(.45f * F.MoonFraction * (1.f-Daylight) *
                FMath::SmoothStep(0.f,12.f,F.MoonAltitude) * (1.f-.8f*F.Cloud));
            Sky->SetIntensity(FMath::Lerp(.14f,.95f,Daylight));
            Haze->SetFogDensity(.014f+.028f*F.Cloud+.025f*F.Wet+(F.Weather == 1 ? .055f : 0.f));
            L.Interior(this,Packet);
            if (L.bInside)
            {
                Sky->SetIntensity(Packet.Room.Ambient);
                Sun->SetIntensity(.5f*Packet.Room.Ambient);
                Moon->SetIntensity(0);
                Haze->SetFogDensity(0);
            }
            L.Weather(1.f-Daylight,L.bInside ? 0.f : F.Wet,L.bInside ? 0.f : F.Snow);
            L.Animate(this,Packet);
        }
    }
    if (!L.Last) return;
    const UGameViewportClient* Client = GetWorld()->GetGameViewport();
    const bool bFocused = Client && Client->Viewport && Client->Viewport->HasFocus();
    L.Controls(this,Now,(L.bInside && !L.Room.IsValid()) || !bFocused || Now-L.Seen > .5);
    L.Stream(this,Now);
}
