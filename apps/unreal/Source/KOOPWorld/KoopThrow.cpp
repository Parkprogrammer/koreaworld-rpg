#include "KoopGameMode.h"
#include "KoopArc.h"
#include "Async/Async.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/StaticMesh.h"
#include "GameFramework/Pawn.h"
#include "GameFramework/PawnMovementComponent.h"
#include "HAL/PlatformProcess.h"
#include "HAL/PlatformTime.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Serialization/JsonSerializer.h"

namespace
{
FVector PositionCm(const TArray<TSharedPtr<FJsonValue>>& Row, int32 I)
{
    return FVector(-Row[I+2]->AsNumber(), Row[I]->AsNumber(), Row[I+1]->AsNumber()) * 100.;
}
}

bool AKoopController::PrepareShore()
{
    if (Stone && Drops) return true;
    const auto Data = Document->GetObjectField(TEXT("metadata"))->GetObjectField(TEXT("shore"));
    Shore = PositionCm(Data->GetArrayField(TEXT("origin")), 0);
    Aim = PositionCm(Data->GetArrayField(TEXT("direction")), 0).GetSafeNormal();
    Period = Data->GetNumberField(TEXT("period"));
    WindLimit = Data->GetNumberField(TEXT("limit"));
    UStaticMesh* Sphere = LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    if (!Sphere) return false;
    for (int32 I = 0; I < 2; ++I)
    {
        auto* Group = NewObject<UInstancedStaticMeshComponent>(this);
        Group->SetMobility(EComponentMobility::Movable);
        Group->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Group->SetCanEverAffectNavigation(false);
        Group->SetStaticMesh(Sphere);
        Group->SetCastShadow(I == 0);
        if (auto* Mat = UMaterialInstanceDynamic::Create(Sphere->GetMaterial(0), this))
        {
            Mat->SetVectorParameterValue(TEXT("Color"), I ? FLinearColor(.58f,.85f,.91f) : FLinearColor(.16f,.13f,.11f));
            Group->SetMaterial(0, Mat);
        }
        Group->RegisterComponent();
        if (I) Drops = Group;
        else Stone = Group;
    }
    return true;
}

void AKoopController::ResetThrow()
{
    Wind = Flight = -1.;
    UpdateRipples();
    if (Stone) Stone->ClearInstances();
    if (Drops) Drops->ClearInstances();
}

// The trajectory is already decided by the shared rules. Move only the
// reflected light on the water. Skip the launch point at index zero.
void AKoopController::UpdateRipples()
{
    static const FName Keys[] = {
        TEXT("Hit0"), TEXT("Hit1"), TEXT("Hit2"), TEXT("Hit3"), TEXT("Hit4"), TEXT("Hit5")
    };
    static_assert(UE_ARRAY_COUNT(Keys) == KoopArc::RippleSlots);
    KoopArc::Ripples(Contacts, Contacts.Num(), Flight, [this](int Slot, double East, double South, double Age)
    {
        for (const auto& Mat : RiverMaterials)
            Mat->SetVectorParameterValue(Keys[Slot], FLinearColor(float(East), float(South), float(Age), 1.f));
    });
}

void AKoopController::Toss(bool bReplay)
{
    if (!bShore || ThrowEntry.IsEmpty() || bThrowPending || Flight >= 0) return;
    if (bReplay)
    {
        if (!Contacts.IsEmpty()) { Wind = -1.; Flight = 0.; }
        return;
    }
    const double Now = FPlatformTime::Seconds();
    if (Wind < 0 || Now - Wind > WindLimit)
    {
        Wind = Now;
        return;
    }
    const int32 Millis = FMath::RoundToInt((Now - Wind) * 1000.);
    Wind = -1.;
    bThrowPending = true;
    const FString Args = FString::Printf(TEXT("\"%s\" %d %d %d %d"), *ThrowEntry, Millis,
        FMath::RandRange(0, 999999), Best, Throws);
    const TWeakObjectPtr<AKoopController> Weak(this);
    Async(EAsyncExecution::ThreadPool, [Weak, Runtime = LocalRuntime, Args]()
    {
        int32 Code = -1;
        FString Result, Errors;
        if (!FPlatformProcess::ExecProcess(*Runtime, *Args, &Code, &Result, &Errors) || Code != 0)
            Result.Empty();
        AsyncTask(ENamedThreads::GameThread, [Weak, Text = MoveTemp(Result)]()
        {
            if (Weak.IsValid()) Weak->FinishThrow(Text);
        });
    });
}

void AKoopController::FinishThrow(const FString& Text)
{
    bThrowPending = false;
    TSharedPtr<FJsonObject> Reply;
    if (Text.Len() > 32768 || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Reply) ||
        !Reply || Reply->GetStringField(TEXT("place")) != TEXT("seoul") ||
        Reply->GetIntegerField(TEXT("throws")) != Throws + 1 || Reply->GetIntegerField(TEXT("prev")) != Best ||
        !Reply->HasTypedField<EJson::Array>(TEXT("points")))
    {
        Notice = bEnglish ? TEXT("Throw unavailable") : TEXT("돌을 던질 수 없습니다");
        NoticeTime = 3;
        RefreshText();
        return;
    }
    const auto& Points = Reply->GetArrayField(TEXT("points"));
    const int32 Skips = Reply->GetIntegerField(TEXT("n"));
    if (Skips < 0 || Skips > 12 || Points.Num() != Skips + 2) return;
    TArray<FVector4> Next;
    for (const auto& Point : Points)
    {
        const auto& Row = Point->AsArray();
        if (Row.Num() != 4) return;
        const double T = Row[0]->AsNumber();
        if (Next.IsEmpty() ? T != 0 : T <= Next.Last().W) return;
        Next.Emplace(PositionCm(Row, 1), T);
    }
    Contacts = MoveTemp(Next);
    Best = Reply->GetIntegerField(TEXT("best"));
    Throws = Reply->GetIntegerField(TEXT("throws"));
    Gravity = Reply->GetNumberField(TEXT("gravity")) * 100.;
    if (bShore) Flight = 0.;
    RefreshText();
}

void AKoopController::FollowThrow(float DeltaSeconds)
{
    auto* Pawn = GetPawn();
    if (!Pawn || !Stone || !Drops) return;
    if (auto* Move = Pawn->GetMovementComponent()) Move->StopMovementImmediately();
    const FVector Side = FVector::CrossProduct(Aim, FVector::UpVector);
    FVector Eye = Shore - Aim * 340. + Side * 140. + FVector(0, 0, 265);
    FVector Target = Shore + Aim * 1100. + FVector(0, 0, 40);
    if (Flight >= 0 && Contacts.Num() >= 2)
    {
        Flight += DeltaSeconds * .68;
        UpdateRipples();
        const double End = Contacts.Last().W;
        int32 Step = 1;
        while (Step < Contacts.Num() - 1 && Flight > Contacts[Step].W) ++Step;
        const FVector4 A = Contacts[Step - 1], B = Contacts[Step];
        const double Dt = B.W - A.W, Age = Flight - A.W;
        FVector P = FMath::Lerp(FVector(A), FVector(B), FMath::Clamp(Age / Dt, 0., 1.));
        P.Z += KoopArc::Rise(Dt, Age, Gravity);
        Stone->ClearInstances();
        if (Flight < End)
            Stone->AddInstance(FTransform(FRotator(10, Flight * 1700., 8), P, FVector(.124,.102,.052)), true);
        Drops->ClearInstances();
        TArray<FTransform> Spray;
        for (int32 I = 1; I < Contacts.Num(); ++I)
        {
            const double T = Flight - Contacts[I].W;
            if (T < 0 || T >= 1.05) continue;
            const FVector Hit(Contacts[I]);
            for (int32 J = 0; J < 24; ++J)
            {
                const double Angle = J * UE_DOUBLE_PI / 12.;
                const FVector Axis(FMath::Cos(Angle), FMath::Sin(Angle), 0);
                const FVector V = Axis * (40. + 23.*(J%5)) + Aim * 110. + FVector(0,0,130. + 26.*(J%7));
                const FVector Drop = Hit + V*T - FVector(0, 0, .5*Gravity*T*T);
                if (Drop.Z > Hit.Z) Spray.Emplace(FQuat::Identity, Drop, FVector(.032,.032,.052));
            }
        }
        if (!Spray.IsEmpty()) Drops->AddInstances(Spray, false, true, false);
        const double Fade = FMath::SmoothStep(0., .6, Flight) * (1. - FMath::SmoothStep(End + .55, End + 1.65, Flight));
        Eye = FMath::Lerp(Eye, P - Aim * 565. + Side * 350. + FVector(0,0,225), Fade);
        Target = FMath::Lerp(Target, P + Aim * 130., Fade);
        if (Flight >= End + 1.65) ResetThrow();
    }
    Pawn->SetActorLocation(Eye);
    SetControlRotation((Target - Eye).Rotation());
    if (Wind >= 0 && FPlatformTime::Seconds() - Wind > WindLimit) Wind = -1.;
    if ((TextInterval -= DeltaSeconds) <= 0)
    {
        RefreshText();
        TextInterval = .033f;
    }
}
