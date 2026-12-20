#include "KoopGameMode.h"
#include "KoopDetail.h"

#include "Async/Async.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/DefaultPawn.h"
#include "GameFramework/FloatingPawnMovement.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformApplicationMisc.h"
#include "HAL/PlatformProcess.h"
#include "HAL/PlatformTime.h"
#include "InputCoreTypes.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/PackageName.h"
#include "Misc/Paths.h"
#include "Serialization/JsonSerializer.h"
#include "Styling/CoreStyle.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/Layout/SConstraintCanvas.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/Text/STextBlock.h"

namespace
{
using FKoopJson = TSharedPtr<FJsonObject>;
const FVector LampOrigin(-50000, 36000, 220000);
const FString AssetRoot(TEXT("/Game/KOOP/Generated/V2/"));

FVector VectorField(const FKoopJson& Obj, const TCHAR* Key)
{
    const auto& V = Obj->GetArrayField(Key);
    return FVector(V[0]->AsNumber(), V[1]->AsNumber(), V[2]->AsNumber());
}

bool ReadJson(const FString& Text, FKoopJson& Result)
{
    return FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Result) && Result.IsValid();
}

bool ValidDay(const FKoopJson& Entry)
{
    if (!Entry.IsValid() || !Entry->HasTypedField<EJson::Array>(TEXT("samples")) ||
        !Entry->HasTypedField<EJson::Array>(TEXT("residents")) ||
        Entry->GetArrayField(TEXT("samples")).Num() != 48 ||
        !Entry->GetArrayField(TEXT("residents")).Num()) return false;
    if (!Entry->HasTypedField<EJson::Object>(TEXT("sun"))) return false;
    const auto SunData = Entry->GetObjectField(TEXT("sun"));
    if (!SunData->HasTypedField<EJson::Array>(TEXT("track")) || SunData->GetArrayField(TEXT("track")).Num() != 48) return false;
    for (const auto& Row : SunData->GetArrayField(TEXT("track")))
    {
        const auto Info = Row->AsObject();
        if (!Info || !Info->HasTypedField<EJson::Number>(TEXT("phase")) ||
            !Info->HasTypedField<EJson::Object>(TEXT("sun")) || !Info->HasTypedField<EJson::Object>(TEXT("moon"))) return false;
    }
    for (const auto& Frame : Entry->GetArrayField(TEXT("samples")))
    {
        const auto S = Frame->AsObject();
        if (!S || S->GetIntegerField(TEXT("schema")) != 1 ||
            S->GetStringField(TEXT("world")) != TEXT("seoulworld-rpg")) return false;
    }
    for (const auto& Person : Entry->GetArrayField(TEXT("residents")))
        if (Person->AsObject()->GetArrayField(TEXT("activity")).Num() != 48) return false;
    return true;
}

UStaticMesh* ReadMesh(const FString& Package)
{
    if (!FPackageName::DoesPackageExist(Package)) return nullptr;
    const FString Object = Package + TEXT(".") + FPackageName::GetShortName(Package);
    return LoadObject<UStaticMesh>(nullptr, *Object);
}
}

AKoopGameMode::AKoopGameMode()
{
    DefaultPawnClass = ADefaultPawn::StaticClass();
    PlayerControllerClass = AKoopController::StaticClass();
}

void AKoopController::BeginPlay()
{
    Super::BeginPlay();
    if (!IsLocalController()) return;
    SetActorHiddenInGame(false);
    bContext = !FParse::Param(FCommandLine::Get(), TEXT("KoopCentre"));
    bVerify = FParse::Param(FCommandLine::Get(), TEXT("KoopVerify"));
    bMeasure = FParse::Param(FCommandLine::Get(), TEXT("KoopBenchmark"));
    bBase = FParse::Param(FCommandLine::Get(), TEXT("KoopBase"));
    bEnglish = FParse::Param(FCommandLine::Get(), TEXT("KoopEnglish"));
    FString Review;
    if (FParse::Value(FCommandLine::Get(), TEXT("KoopCapture="), Review))
    {
        FGuid Run;
        if (!FGuid::ParseExact(Review, EGuidFormats::Digits, Run))
        {
            FPlatformMisc::RequestExitWithStatus(false, 2);
            return;
        }
        ReviewDirectory = FPaths::ConvertRelativePathToFull(
            FPaths::Combine(FPaths::ProjectSavedDir(), TEXT("KOOP-Review"), Review));
        if (!IFileManager::Get().MakeDirectory(*ReviewDirectory, true))
        { Fail(TEXT("Cannot create review directory")); return; }
    }
    CreatePanel();
    if (!LoadWorld())
    {
        Fail(TEXT("Run the KO-OP editor bake and check the pack."));
        return;
    }
    SetupLighting();
    bLoaded = true;
    SetInputMode(FInputModeGameOnly());
    ResetView();
    UpdateView();
}

bool AKoopController::LoadWorld()
{
    FString Text;
    const FString Filename = FPaths::Combine(FPaths::ProjectContentDir(), TEXT("KOOP/Runtime/World.json"));
    if (!FFileHelper::LoadFileToString(Text, *Filename) || !ReadJson(Text, Document) ||
        Document->GetIntegerField(TEXT("schema")) != 1 ||
        Document->GetStringField(TEXT("world")) != TEXT("seoulworld-rpg") ||
        Document->GetStringField(TEXT("unit")) != TEXT("cm") ||
        Document->GetArrayField(TEXT("days")).Num() != 2) return false;
    for (const auto& V : Document->GetArrayField(TEXT("days")))
        if (!ValidDay(V->AsObject())) return false;
    const auto Layout = Document->GetObjectField(TEXT("layout"));
    for (const auto* Field : { TEXT("instances"), TEXT("trees") })
        for (const auto& Value : Layout->GetArrayField(Field))
        {
            const auto Row = Value->AsObject();
            Placements.FindOrAdd(Row->GetStringField(TEXT("asset"))).Emplace(
                FRotator(0, Row->GetNumberField(TEXT("yaw")), 0),
                VectorField(Row, TEXT("location")), VectorField(Row, TEXT("scale")));
            ++PlacedCount;
        }
#if !UE_BUILD_SHIPPING
    // Set by the local launcher, never by downloaded assets, URLs or save data.
    LocalRuntime = FPlatformMisc::GetEnvironmentVariable(TEXT("KOOP_NODE"));
    LocalEntry = FPlatformMisc::GetEnvironmentVariable(TEXT("KOOP_DAY_SCRIPT"));
    if (FPaths::IsRelative(LocalEntry) || FPaths::IsRelative(LocalRuntime) ||
        !FPaths::FileExists(LocalEntry) || !FPaths::FileExists(LocalRuntime)) LocalRuntime.Empty();
    if (!LocalRuntime.IsEmpty())
    {
        const auto Script = FPaths::Combine(FPaths::GetPath(LocalEntry), TEXT("throw.mjs"));
        if (FPaths::FileExists(Script)) ThrowEntry = Script;
    }
#endif
    return DrawGroups(false);
}

bool AKoopController::DrawGroups(bool bModelsOnly)
{
    for (const auto& Value : Document->GetArrayField(TEXT("groups")))
    {
        const auto Group = Value->AsObject();
        if (Group->GetStringField(TEXT("id")) == TEXT("context") && !bContext) continue;
        if (bModelsOnly && Group->GetStringField(TEXT("category")) == TEXT("map")) continue;
        const FString ID = Group->GetStringField(TEXT("id"));
        if ((Placements.Contains(ID) || Group->GetStringField(TEXT("category")) == TEXT("map")) &&
            !DrawGroup(Group)) return false;
        if ((ID == Document->GetStringField(TEXT("light")) || ID == Document->GetStringField(TEXT("entrance"))) &&
            !DrawGroup(Group, true)) return false;
    }
    return true;
}

bool AKoopController::DrawGroup(const FKoopJson& Group, bool bShowcase)
{
    const FString ID = Group->GetStringField(TEXT("id"));
    const FString Category = Group->GetStringField(TEXT("category"));
    const bool bEntry = ID == Document->GetStringField(TEXT("entrance"));
    const bool bMap = Category == TEXT("map");
    auto& Destination = bShowcase ? Studio : City;
    TArray<FTransform> Single;
    Single.Emplace(bShowcase ? LampOrigin : FVector::ZeroVector);
    const auto* Poses = bShowcase || bMap ? &Single : Placements.Find(ID);
    if (!Poses) return false;

    const bool bLayered = !bBase && !bShowcase && !bMap && Group->GetArrayField(TEXT("variants")).Num() > 1;
    FKoopModelLevels* Model = bLayered ? &Levels.FindOrAdd(ID) : nullptr;
    // Select a complete model, never a mixture of pieces from different tiers.
    for (const auto& Value : Group->GetArrayField(TEXT("variants")))
    {
        const auto Variant = Value->AsObject();
        const FString Tier = Variant->GetStringField(TEXT("tier"));
        if (bBase && Tier != TEXT("base")) continue;
        const int32 Level = Tier == TEXT("ultra") ? 2 : Tier == TEXT("detail") ? 1 : 0;
        if (Model && !Model->Batches[Level].IsEmpty()) continue;
        const auto& Parts = Variant->GetArrayField(TEXT("parts"));
        TArray<UStaticMesh*> Meshes;
        const bool bAuthored = Variant->HasField(TEXT("package"));
        if (bAuthored)
        {
            const FString Path = Variant->GetStringField(TEXT("package"));
            if (!Path.StartsWith(TEXT("/Game/KOOP/Art/"))) continue;
            UStaticMesh* Art = ReadMesh(Path);
            if (!Art) continue;
            const auto Bounds = Art->GetBoundingBox();
            if (!Bounds.Min.Equals(VectorField(Variant, TEXT("min")), .2) ||
                !Bounds.Max.Equals(VectorField(Variant, TEXT("max")), .2)) continue;
            Meshes.Add(Art);
        }
        else
        {
            for (const auto& Part : Parts)
            {
                const auto Name = Part->AsObject()->GetStringField(TEXT("name"));
                UStaticMesh* Mesh = ReadMesh(AssetRoot + Name);
                if (!Mesh) break;
                Meshes.Add(Mesh);
            }
            if (Meshes.Num() != Parts.Num() || !Meshes.Num()) continue;
        }
        if (bShowcase)
        {
            if (bEntry) EntranceTier = Tier;
            else LampTier = Tier;
        }
        for (int32 I = 0; I < Meshes.Num(); ++I)
        {
            auto* Batch = NewObject<UInstancedStaticMeshComponent>(this);
            Batch->SetMobility(EComponentMobility::Movable);
            Batch->SetStaticMesh(Meshes[I]);
            Batch->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Batch->SetCanEverAffectNavigation(false);
            if (ID == TEXT("context")) Batch->ComponentTags.Add(TEXT("Context"));
            if (ID == TEXT("banks"))
            {
                Batch->ComponentTags.Add(TEXT("Banks"));
                Batch->SetCullDistance(30000.f);
            }
            if (!bMap) Batch->ComponentTags.Add(TEXT("Variant"));
            if (bEntry && bShowcase) Batch->ComponentTags.Add(TEXT("Entrance"));
            if (!bAuthored)
            {
                const auto Part = Parts[I]->AsObject();
                const FString Surface = Part->GetStringField(TEXT("material"));
                auto* Mat = UMaterialInstanceDynamic::Create(Meshes[I]->GetMaterial(0), this);
                if (!Mat) return false;
                Mat->SetScalarParameterValue(TEXT("SurfaceRoughness"), Part->GetNumberField(TEXT("roughness")));
                Mat->SetScalarParameterValue(TEXT("SurfaceMetal"), Part->GetNumberField(TEXT("metal")));
                Mat->SetScalarParameterValue(TEXT("SurfaceSpecular"), Part->GetNumberField(TEXT("specular")));
                if (Surface == TEXT("prop"))
                {
                    if (Part->HasField(TEXT("maps")))
                    {
                        Mat->SetScalarParameterValue(TEXT("NormalScale"), Part->GetNumberField(TEXT("normalScale")));
                        Mat->SetScalarParameterValue(TEXT("Occlusion"), Part->GetNumberField(TEXT("occlusion")));
                    }
                    const auto Glow = VectorField(Part, TEXT("emission"));
                    Mat->SetScalarParameterValue(TEXT("LensR"), Glow.X);
                    Mat->SetScalarParameterValue(TEXT("LensG"), Glow.Y);
                    Mat->SetScalarParameterValue(TEXT("LensB"), Glow.Z);
                }
                if (Surface == TEXT("water")) Batch->SetCastShadow(false);
                Batch->SetMaterial(0, Mat);
                Dynamic.Add(Mat);
            }
            if (Model) Batch->SetRemoveSwap();
            Batch->RegisterComponent();
            if (Model) Model->Batches[Level].Emplace(Batch);
            else Batch->AddInstances(*Poses, false, true, false);
            Destination.Add(Batch);
        }
        if (!Model || Level == 0) return true;
    }
    UE_LOG(LogTemp, Error, TEXT("No complete model for %s"), *ID);
    return false;
}

void AKoopController::UpdateLevels(bool bForce)
{
    const APawn* Pawn = GetPawn();
    if (!Pawn || bStudio || Levels.IsEmpty()) return;
    const FVector Eye = Pawn->GetActorLocation();
    if (!bForce && FVector::DistSquared(LastEye, Eye) < 90000.) return;
    LastEye = Eye;
    for (auto& Pair : Levels)
    {
        auto& Model = Pair.Value;
        const auto& Poses = Placements.FindChecked(Pair.Key);
        const bool bInitial = Model.Entries.IsEmpty();
        if (bInitial)
        {
            Model.Entries.SetNum(Poses.Num());
            for (auto& Rows : Model.Owner) Rows.SetNumUninitialized(Poses.Num());
        }
        const bool bDetail = !Model.Batches[1].IsEmpty();
        const bool bUltra = !Model.Batches[2].IsEmpty();
        for (int32 I = 0; I < Poses.Num(); ++I)
        {
            const double Distance = FVector::Distance(Eye, Poses[I].GetLocation());
            const uint8 Previous = Model.Entries[I].Tier;
            const uint8 Tier = KoopDetail::Select(Distance, Previous, bDetail, bUltra);
            if (!bInitial && Tier == Previous) continue;
            const auto Edit = KoopDetail::Reassign(I, Tier, Model.Entries, Model.Owner, Model.Count);
            if (bInitial) continue;
            for (const auto& Part : Model.Batches[Previous])
                if (!Part.IsValid() || !Part->RemoveInstance(Edit.Removed))
                { Fail(TEXT("Cannot remove a detail instance")); return; }
            for (const auto& Part : Model.Batches[Tier])
                if (!Part.IsValid() || Part->AddInstance(Poses[I], true) != Edit.Added)
                { Fail(TEXT("Mismatched detail slots")); return; }
        }
        if (!bInitial) continue;
        // Upload each level once on first load. Later frames touch only movers.
        for (int32 J = 0; J < 3; ++J)
        {
            if (!Model.Count[J]) continue;
            TArray<FTransform> Group;
            Group.Reserve(Model.Count[J]);
            for (int32 K = 0; K < Model.Count[J]; ++K) Group.Add(Poses[Model.Owner[J][K]]);
            for (const auto& Part : Model.Batches[J])
                if (Part.IsValid()) Part->AddInstances(Group, false, true, false);
        }
    }
}

void AKoopController::ToggleModels()
{
    bBase = !bBase;
    Levels.Reset();
    for (auto* Set : { &City, &Studio })
        for (int32 I = Set->Num() - 1; I >= 0; --I)
        {
            auto* Batch = (*Set)[I].Get();
            if (!Batch->ComponentHasTag(TEXT("Variant"))) continue;
            if (auto* Mat = Cast<UMaterialInstanceDynamic>(Batch->GetMaterial(0))) Dynamic.Remove(Mat);
            Batch->DestroyComponent();
            Set->RemoveAtSwap(I);
        }
    if (!DrawGroups(true)) { Fail(TEXT("Missing base assets")); return; }
    UpdateView();
}

void AKoopController::SetupLighting()
{
    Sun = NewObject<UDirectionalLightComponent>(this);
    Sun->SetMobility(EComponentMobility::Movable);
    Sun->SetAtmosphereSunLight(true);
    Sun->SetCastShadows(true);
    Sun->RegisterComponent();
    Moon = NewObject<UDirectionalLightComponent>(this);
    Moon->SetMobility(EComponentMobility::Movable);
    Moon->SetAtmosphereSunLight(true);
    Moon->SetAtmosphereSunLightIndex(1);
    Moon->SetCastShadows(false);
    Moon->SetLightColor(FLinearColor(.57f, .69f, 1.f));
    Moon->RegisterComponent();
    Atmosphere = NewObject<USkyAtmosphereComponent>(this);
    Atmosphere->SetMobility(EComponentMobility::Movable);
    Atmosphere->RegisterComponent();
    Sky = NewObject<USkyLightComponent>(this);
    Sky->SetMobility(EComponentMobility::Movable);
    Sky->SetRealTimeCapture(true);
    Sky->RegisterComponent();
    Haze = NewObject<UExponentialHeightFogComponent>(this);
    Haze->SetMobility(EComponentMobility::Movable);
    Haze->SetFogDensity(.014f);
    Haze->RegisterComponent();
}

FKoopJson AKoopController::Sequence() const
{
    return Day == 2 ? CustomDay : Document->GetArrayField(TEXT("days"))[Day]->AsObject();
}

void AKoopController::TimeChange()
{
    const auto Track = Sequence()->GetObjectField(TEXT("sun"))->GetArrayField(TEXT("track"))[Slot]->AsObject();
    const auto Solar = Track->GetObjectField(TEXT("sun"));
    const auto Lunar = Track->GetObjectField(TEXT("moon"));
    const float Altitude = Solar->GetNumberField(TEXT("alt"));
    const float MoonHeight = Lunar->GetNumberField(TEXT("alt"));
    const float Phase = Track->GetNumberField(TEXT("phase"));
    const float Light = FMath::SmoothStep(-6.f, 7.f, Altitude);
    // The light ray travels away from the source. Engine X is true north.
    Sun->SetWorldRotation(bStudio ? FRotator(-34., -25., 0.) :
        FRotator(-Altitude, Solar->GetNumberField(TEXT("az")) + 180., 0.));
    Moon->SetWorldRotation(FRotator(-MoonHeight, Lunar->GetNumberField(TEXT("az")) + 180., 0.));
    // Artist exposure for the preview, separate from astronomical directions.
    Sun->SetIntensity(bStudio ? 7.f : 8.f * FMath::SmoothStep(-2.f, 12.f, Altitude));
    Sun->SetLightColor(FLinearColor::LerpUsingHSV(
        FLinearColor(1.f, .42f, .18f), FLinearColor(1.f, .93f, .78f), FMath::SmoothStep(0.f, 15.f, Altitude)));
    Moon->SetIntensity(bStudio ? 0.f : .45f * Phase * (1.f - Light) * FMath::SmoothStep(0.f, 12.f, MoonHeight));
    Sky->SetIntensity(FMath::Lerp(.14f, .95f, Light));
    for (const auto& Mat : Dynamic) Mat->SetScalarParameterValue(TEXT("Night"), 1.f - Light);
    RefreshText();
}

void AKoopController::UpdateView()
{
    for (auto& Mesh : City)
        Mesh->SetVisibility(!bStudio && (bContext || !Mesh->ComponentHasTag(TEXT("Context"))) &&
            (!bBase || !Mesh->ComponentHasTag(TEXT("Banks"))));
    for (auto& Mesh : Studio) Mesh->SetVisibility(bStudio && (Mesh->ComponentHasTag(TEXT("Entrance")) == bEntrance));
    UpdateLevels(true);
    TimeChange();
}

void AKoopController::Shot(int32 View)
{
    APawn* Pawn = GetPawn();
    if (!Pawn) return;
    static const FVector Cameras[] = {
        FVector(-86000, 54300, 21500), FVector(-50000, 31800, 6000),
        FVector(-80000, 58000, 6800), FVector(-33000, 42000, 4300),
    };
    static const FRotator Angles[] = {
        FRotator(-26.4, -29.2, 0), FRotator(-26, -15, 0),
        FRotator(-25, -46, 0), FRotator(-12, 135, 0),
    };
    const FVector Offset = bEntrance ? FVector(-1230, 425, 448) : FVector(-193, 65, 83);
    const FVector Position = bStudio ? LampOrigin + Offset : Cameras[View];
    const FRotator Angle = bStudio ? (LampOrigin + FVector(0, 0, bEntrance ? 260 : 40) - Position).Rotation() : Angles[View];
    Pawn->SetActorEnableCollision(false);
    Pawn->SetActorLocationAndRotation(Position, Angle, false, nullptr, ETeleportType::TeleportPhysics);
    SetControlRotation(Angle);
    if (UFloatingPawnMovement* Movement = Cast<UFloatingPawnMovement>(Pawn->GetMovementComponent()))
    {
        Movement->StopMovementImmediately();
        Movement->MaxSpeed = bStudio ? 65.f : 3200.f;
        Movement->Acceleration = bStudio ? 200.f : 7400.f;
        Movement->Deceleration = bStudio ? 500.f : 12000.f;
    }
    FOV(bStudio ? 45.f : 76.f);
    bFirstPose = false;
}

void AKoopController::ResetView()
{
    if (bShore)
    {
        ResetThrow();
        FollowThrow(0);
        return;
    }
    Shot(bStudio ? 0 : 1);
}

void AKoopController::ChangeLocation(bool bWrite)
{
    APawn* Pawn = GetPawn();
    if (!Pawn || bStudio || bShore) return;
    const auto Meta = Document->GetObjectField(TEXT("metadata"));
    const auto Origin = Meta->GetObjectField(TEXT("origin"));
    const FVector Anchor = VectorField(Meta, TEXT("anchor"));
    const double Lat = Origin->GetNumberField(TEXT("lat")), Lon = Origin->GetNumberField(TEXT("lon"));
    const double Kx = Origin->GetNumberField(TEXT("kx")), Kz = Origin->GetNumberField(TEXT("kz"));
    const FVector P = Pawn->GetActorLocation();
    NoticeTime = 3;
    if (bWrite)
    {
        const FString Link = FString::Printf(TEXT("%s?lat=%.5f&lon=%.5f"), *Document->GetStringField(TEXT("share")),
            Lat - (Anchor.Z - P.X * .01) / Kz, Lon + (Anchor.X + P.Y * .01) / Kx);
        FPlatformApplicationMisc::ClipboardCopy(*Link);
        Notice = bEnglish ? TEXT("Camera location copied") : TEXT("카메라 위치를 복사했습니다");
        return;
    }
    Notice = bEnglish ? TEXT("Expected a link in this area") : TEXT("번동 안의 위치가 필요합니다");
    FString Link, Before, Query;
    FPlatformApplicationMisc::ClipboardPaste(Link);
    if (Link.Len() > 4096 || !Link.Split(TEXT("?"), &Before, &Query)) return;
    double A = 0, B = 0;
    TArray<FString> Fields;
    Query.ParseIntoArray(Fields, TEXT("&"), true);
    for (const FString& Field : Fields)
    {
        FString Key, Value;
        if (!Field.Split(TEXT("="), &Key, &Value) || !Value.IsNumeric()) continue;
        if (Key == TEXT("lat")) A = FCString::Atod(*Value);
        if (Key == TEXT("lon")) B = FCString::Atod(*Value);
    }
    const double North = Anchor.Z - (Lat - A) * Kz;
    const double East = (B - Lon) * Kx - Anchor.X;
    if (North < -1000.6 || North > .6 || East < -.6 || East > 1000.6) return;
    Pawn->SetActorLocation(FVector(FMath::Clamp(North, -1000., 0.) * 100,
        FMath::Clamp(East, 0., 1000.) * 100, 13500));
    SetControlRotation(FRotator(-52, 0, 0));
    Notice = bEnglish ? TEXT("Moved to shared location") : TEXT("공유한 위치로 이동했습니다");
}

void AKoopController::CalculateDay()
{
    if (LocalRuntime.IsEmpty() || bBusy) return;
    bBusy = true;
    bPlaying = false;
    const FString Arguments = FString::Printf(TEXT("\"%s\" %d %d"), *LocalEntry, StagedDay, StagedWage);
    const TWeakObjectPtr<AKoopController> Weak(this);
    Async(EAsyncExecution::ThreadPool, [Weak, Runtime = LocalRuntime, Arguments]()
    {
        int32 ExitCode = -1;
        FString Result, Errors;
        const bool bStarted = FPlatformProcess::ExecProcess(*Runtime, *Arguments, &ExitCode, &Result, &Errors);
        if (!bStarted || ExitCode != 0) Result.Empty();
        AsyncTask(ENamedThreads::GameThread, [Weak, Text = MoveTemp(Result)]()
        {
            if (Weak.IsValid()) Weak->FinishDay(Text);
        });
    });
    RefreshText();
}

void AKoopController::FinishDay(const FString& Text)
{
    bBusy = false;
    FKoopJson Response;
    if (Text.Len() < 8388608 && ReadJson(Text, Response) && ValidDay(Response) &&
        Response->GetIntegerField(TEXT("offset")) == StagedDay && Response->GetIntegerField(TEXT("wage")) == StagedWage)
    {
        CustomDay = Response;
        Day = 2;
        bAlternative = true;
        Notice = bEnglish ? TEXT("New day ready") : TEXT("새로운 하루를 계산했습니다");
    }
    else Notice = bEnglish ? TEXT("Keeping previous result") : TEXT("계산에 실패해 기존 결과를 유지합니다");
    NoticeTime = 3;
    TimeChange();
}

void AKoopController::CreatePanel()
{
    if (!GEngine || !GEngine->GameViewport) return;
    Panel = SNew(SConstraintCanvas)
    + SConstraintCanvas::Slot()
    .Anchors(FAnchors(0, 0)).Alignment(FVector2D::ZeroVector).AutoSize(true)
    .Offset(FMargin(26, 26, 0, 0))
    [
        SNew(SBorder)
        .BorderImage(FCoreStyle::Get().GetBrush(TEXT("WhiteBrush")))
        .BorderBackgroundColor(FLinearColor(.009f,.024f,.038f,.91f))
        .Padding(FMargin(22, 18))
        .Visibility(EVisibility::HitTestInvisible)
        [
            SNew(SVerticalBox)
            + SVerticalBox::Slot().AutoHeight()
            [
                SNew(STextBlock)
                .Text(FText::FromString(TEXT("KO-OP     /     SEOUL      01")))
                .Font(FCoreStyle::GetDefaultFontStyle(TEXT("Bold"), 14))
                .ColorAndOpacity(FLinearColor(.32f,.92f,.76f))
            ]
            + SVerticalBox::Slot().AutoHeight().Padding(0, 11, 0, 0)
            [
                SNew(STextBlock)
                .Text_Lambda([Weak = TWeakObjectPtr<AKoopController>(this)]()
                { return Weak.IsValid() ? FText::FromString(Weak->Display) : FText::GetEmpty(); })
                .Font(FCoreStyle::GetDefaultFontStyle(TEXT("Regular"), 12))
                .ColorAndOpacity(FLinearColor::White)
            ]
        ]
    ];
    GEngine->GameViewport->AddViewportWidgetContent(Panel.ToSharedRef(), 15);
}

void AKoopController::RefreshText()
{
    const auto Seq = Sequence();
    const auto Sample = Seq->GetArrayField(TEXT("samples"))[Slot]->AsObject();
    const auto Economy = bAlternative ? Seq->GetObjectField(TEXT("alternativeEconomy")) : Sample->GetObjectField(TEXT("economy"));
    const auto& People = Seq->GetArrayField(TEXT("residents"));
    const auto Row = People[Person % People.Num()]->AsObject();
    const FString Act = Row->GetArrayField(TEXT("activity"))[Slot]->AsString();
    const TMap<FString, FString> Actions = { { TEXT("TRANSIT"), TEXT("이동") }, { TEXT("HOME"), TEXT("집") },
        {TEXT("OUT"), TEXT("외출")}, {TEXT("WORK"), TEXT("근무")}, {TEXT("SCHOOL"), TEXT("학교")} };
    const FString ShownActivity = bEnglish ? Act : Actions.FindRef(Act);
    FString ID = Row->GetStringField(TEXT("id"));
    ID.RemoveFromStart(TEXT("sample:2026:"));
    auto Local = [this](const TCHAR* Ko, const TCHAR* En) { return bEnglish ? En : Ko; };
    Display = bStudio ? Local(TEXT("산책로 보행등    /    예시"), TEXT("Illustrative path light")) :
        Local(TEXT("강북구 번동    /    우이천"), TEXT("Beon-dong    /    Ui Stream"));
    if (bStudio && bEntrance) Display = Local(TEXT("공동현관    /    예시"), TEXT("Illustrative shared entrance"));
    if (bStudio) Display += TEXT("    ") + (bEntrance ? EntranceTier : LampTier).ToUpper();
    Display += FString::Printf(TEXT("\n%s    %02d:%02d  KST\n\n"), *Sample->GetObjectField(TEXT("kst"))->GetStringField(TEXT("date")), Slot/2, Slot%2*30);
    Display += bEnglish ? FString::Printf(TEXT("Resident #%s   %s    /   %d outdoors\n"), *ID, *ShownActivity, Sample->GetArrayField(TEXT("citizens")).Num()) :
        FString::Printf(TEXT("시민 #%s    %s     /    야외 표본 %d명\n"), *ID, *ShownActivity, Sample->GetArrayField(TEXT("citizens")).Num());
    Display += bEnglish ? FString::Printf(TEXT("Wage floor KRW %d   Unemployment %.2f%%\n"), Economy->GetIntegerField(TEXT("minWage")), Economy->GetNumberField(TEXT("unemployment"))) :
        FString::Printf(TEXT("최저임금 %d원    전국 실업률 %.2f%%\n"), Economy->GetIntegerField(TEXT("minWage")), Economy->GetNumberField(TEXT("unemployment")));
    Display += Local(TEXT("지역 일과와 전국 경제 모형 추정\n"), TEXT("Estimated schedules and national indicators\n"));
    if (!LocalRuntime.IsEmpty())
    {
        Display += bEnglish ? FString::Printf(TEXT("Experiment   day %+d    KRW %d\n"), StagedDay, StagedWage) :
        FString::Printf(TEXT("실험    기준일 %+d일     %d원\n"), StagedDay, StagedWage);
        Display += bBusy ? Local(TEXT("계산 중\n"), TEXT("Computing\n")) :
            Local(TEXT("B N 날짜     - + 임금     Enter 계산\n"), TEXT("B N date     - + wage     Enter simulate\n"));
    }
    Display += Local(TEXT("\nWASD 이동    Q E 높이    R 복원\n1 도시    2 보행등    3 현관    M 화질    C 주변\nP 재생    좌우 시간    H 공휴일    V 가정\nTab 시민    L 언어    F1 숨김\nCtrl+C 위치 복사    Ctrl+V 이동"),
        TEXT("\nWASD move    Q E height    R reset\n1 city    2 lamp    3 entrance    M detail    C context\nP play    Arrows time    H holiday    V wage\nTab resident    L language    F1 hide\nCtrl+C copy location    Ctrl+V go"));
    Display += ThrowEntry.IsEmpty() ? Local(TEXT("\n4 강변"), TEXT("\n4 riverbank")) :
        Local(TEXT("\n4 물수제비"), TEXT("\n4 skip stones"));
    if (bShore && !ThrowEntry.IsEmpty())
    {
        Display += Local(TEXT("    K 준비와 던지기    J 다시 보기"), TEXT("    K wind up and release    J replay"));
        Display += bEnglish ? FString::Printf(TEXT("\nPractice     best %d     throws %d"), Best, Throws) :
            FString::Printf(TEXT("\n연습 기록    최고 %d회    던진 돌 %d개"), Best, Throws);
        if (Wind >= 0)
        {
            const double Cycle = FMath::Fmod((FPlatformTime::Seconds() - Wind) / Period, 1.);
            const int32 Power = FMath::RoundToInt((1. - FMath::Abs(2.*Cycle - 1.)) * 100.);
            Display += FString::Printf(TEXT("\n%s    %d%%"), Local(TEXT("힘"), TEXT("Power")), Power);
        }
        else if (bThrowPending) Display += Local(TEXT("\n계산 중"), TEXT("\nCalculating"));
        else if (Contacts.Num() > 1) Display += FString::Printf(TEXT("\n%s    %d"),
            Local(TEXT("튄 횟수"), TEXT("Skips")), Contacts.Num()-2);
    }
    if (NoticeTime > 0) Display += TEXT("\n\n") + Notice;
}

void AKoopController::EndPlay(const EEndPlayReason::Type Reason)
{
    if (Panel && GEngine && GEngine->GameViewport) GEngine->GameViewport->RemoveViewportWidgetContent(Panel.ToSharedRef());
    Panel.Reset();
    Super::EndPlay(Reason);
}

void AKoopController::Fail(const FString& Reason)
{
    Display = Reason;
    bLoaded = false;
    UE_LOG(LogTemp, Error, TEXT("KOOP_FAILED %s"), *Reason);
    if (bVerify || bMeasure || !ReviewDirectory.IsEmpty()) FPlatformMisc::RequestExitWithStatus(false, 2);
}

void AKoopController::RunChecks()
{
    ++CheckedFrames;
    if (bVerify)
    {
        if (CheckedFrames == 12) { bStudio = true; ToggleModels(); ResetView(); }
        if (CheckedFrames == 18) { bEntrance = true; ResetView(); UpdateView(); }
        if (CheckedFrames == 24) { bStudio = false; ToggleModels(); Slot = 37; Day = 1; ResetView(); TimeChange(); }
        if (CheckedFrames == 36)
        {
            if (!GetPawn() || !PlacedCount || !Studio.Num() || !City.Num() || LampTier.IsEmpty() || EntranceTier.IsEmpty())
            {
                Fail(TEXT("Missing scene components"));
                return;
            }
            UE_LOG(LogTemp, Display, TEXT("KOOP_VIEW_OK instances=%d batches=%d light=%s"), PlacedCount, City.Num(), *LampTier);
            FPlatformMisc::RequestExitWithStatus(false, 0);
        }
        return;
    }

    // Use the interval between real ticks rather than simulation time.
    // Attribute the previous frame before changing the camera.
    const double Now = FPlatformTime::Seconds();
    if (MeasureStart == 0.) MeasureStart = LastTick = Now;
    if (LastTick - MeasureStart >= 10. && LastView >= 0)
    {
        FrameTimes.Add((Now - LastTick)*1000.);
        FrameViews.Add(LastView);
    }
    LastTick = Now;
    const double Elapsed = Now - MeasureStart;
    const int32 View = FMath::Clamp(FMath::FloorToInt((Elapsed - 10.) / 10.), 0, 7);
    if (View != LastView)
    {
        LastView = View;
        Slot = View < 4 ? 25 : 37;
        Shot(View % 4);
        TimeChange();
    }
    if (Elapsed < 90.) return;
    FString Csv(TEXT("frame,frame_ms,view\n"));
    for (int32 I = 0; I < FrameTimes.Num(); ++I)
        Csv += FString::Printf(TEXT("%d,%.5f,%d\n"), I, FrameTimes[I], FrameViews[I]);
    const FString Path = FPaths::Combine(FPaths::ProjectSavedDir(), TEXT("KOOP-Frames.csv"));
    if (!FFileHelper::SaveStringToFile(Csv, *Path, FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM))
    {
        Fail(TEXT("Cannot write benchmark"));
        return;
    }
    UE_LOG(LogTemp, Display, TEXT("KOOP_BENCH_OK frames=%d"), FrameTimes.Num());
    bMeasure = false;
    FPlatformMisc::RequestExitWithStatus(false, 0);
}

void AKoopController::PlayerTick(float DeltaSeconds)
{
    Super::PlayerTick(DeltaSeconds);
    if (!bLoaded || !IsLocalController()) return;
    if (bFirstPose) ResetView();
    UpdateLevels();
    if (!ReviewDirectory.IsEmpty()) { RunReview(); return; }
    if (bVerify || bMeasure) { RunChecks(); return; }

    if (NoticeTime > 0 && (NoticeTime -= DeltaSeconds) <= 0) RefreshText();
    const bool bControl = IsInputKeyDown(EKeys::LeftControl) || IsInputKeyDown(EKeys::RightControl);
    auto Press = [this](FKey Key){ return WasInputKeyJustPressed(Key); };
    if (Press(EKeys::F1) && Panel)
        Panel->SetVisibility(Panel->GetVisibility() == EVisibility::Collapsed ? EVisibility::HitTestInvisible : EVisibility::Collapsed);
    if (Press(EKeys::L)) { bEnglish = !bEnglish; RefreshText(); }
    if (Press(EKeys::R)) ResetView();
    if (Press(EKeys::Four) && PrepareShore())
    {
        bShore = true;
        bStudio = false;
        bPlaying = false;
        FOV(76.f);
        ResetView();
        UpdateView();
    }
    if (Press(EKeys::One) || Press(EKeys::Two) || Press(EKeys::Three))
    {
        bShore = false;
        ResetThrow();
        bEntrance = Press(EKeys::Three);
        bStudio = Press(EKeys::Two) || bEntrance;
        ResetView();
        UpdateView();
    }
    if (bShore)
    {
        if (Press(EKeys::K)) Toss(false);
        if (Press(EKeys::J)) Toss(true);
        FollowThrow(DeltaSeconds);
    }
    if (Press(EKeys::M)) ToggleModels();
    if (bControl && (Press(EKeys::C) || Press(EKeys::V)))
    {
        ChangeLocation(Press(EKeys::C));
        RefreshText();
        return;
    }
    if (Press(EKeys::C))
    {
        bContext = !bContext;
        if (bContext && !City.ContainsByPredicate([](const auto& Mesh){ return Mesh->ComponentHasTag(TEXT("Context")); }))
            for (const auto& Group : Document->GetArrayField(TEXT("groups")))
                if (Group->AsObject()->GetStringField(TEXT("id")) == TEXT("context") && !DrawGroup(Group->AsObject()))
                { Fail(TEXT("Missing surrounding tiles")); return; }
        UpdateView();
    }
    if (Press(EKeys::Tab)) { Person = (Person + 1) % Sequence()->GetArrayField(TEXT("residents")).Num(); RefreshText(); }
    if (Press(EKeys::P)) { bPlaying = !bPlaying; Playback = 0; }
    if (Press(EKeys::H) && !bBusy)
    {
        Day = Day == 1 ? 0 : 1;
        StagedDay = Sequence()->GetIntegerField(TEXT("offset"));
        StagedWage = Sequence()->GetIntegerField(TEXT("wage"));
        TimeChange();
    }
    if (Press(EKeys::V)) { bAlternative = !bAlternative; TimeChange(); }
    if (Press(EKeys::Left) || Press(EKeys::Right))
    {
        bPlaying = false;
        Slot = (Slot + (Press(EKeys::Right) ? 1 : 47)) % 48;
        TimeChange();
    }
    if (!bBusy && !LocalRuntime.IsEmpty())
    {
        const int32 DateChange = int32(Press(EKeys::N)) - int32(Press(EKeys::B));
        const int32 WageChange = int32(Press(EKeys::Equals)) - int32(Press(EKeys::Hyphen));
        if (DateChange || WageChange)
        {
            StagedDay = FMath::Clamp(StagedDay + DateChange, -1, 365);
            StagedWage = FMath::Clamp(StagedWage + WageChange * 500, 5000, 30000);
            RefreshText();
        }
        if (Press(EKeys::Enter)) CalculateDay();
    }
    if (bPlaying && (Playback += DeltaSeconds) >= .9f)
    {
        Playback -= .9f;
        Slot = (Slot + 1) % 48;
        TimeChange();
    }
}
