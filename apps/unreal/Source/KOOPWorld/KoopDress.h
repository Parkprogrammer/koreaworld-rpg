#pragma once

#include "KoopOutfit.h"
#include "Async/Async.h"
#include "HAL/FileManager.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"
#include "GameFramework/Actor.h"

namespace KoopFitting
{
inline FVector Vec(KoopLive::Position P) { return FVector(P.X,P.Y,P.Z); }
inline FTransform Local(const KoopOutfit::Basis& B)
{
    const FMatrix M(FPlane(Vec(B.X),0.), FPlane(Vec(B.Y),0.), FPlane(Vec(B.Z),0.), FPlane(Vec(B.Origin),1.));
    return FTransform(M);
}

struct FPrepared
{
    TArray<uint8> Bytes;
    KoopOutfit::View View;
    FProcMeshSection Body,Head;
};
using FReady = TSharedPtr<FPrepared,ESPMode::ThreadSafe>;

// Validate and construct vertex buffers off the game thread. This job owns
// the immutable bytes referenced by View. Never capture an Actor or World.
inline FReady ReadOutfit(const FString& File,uint32 Session,uint32 Revision)
{
    const int64 Length=IFileManager::Get().FileSize(*File);
    if (Length<=0 || Length>KoopOutfit::MaximumBytes) return {};
    FReady Item=MakeShared<FPrepared,ESPMode::ThreadSafe>();
    auto& V=Item->View;
    if (!FFileHelper::LoadFileToArray(Item->Bytes,*File) ||
        !V.Open(Item->Bytes.GetData(),Item->Bytes.Num(),Session,Revision)) return {};
    for (int32 Part=0;Part<2;++Part)
    {
        const bool Face=Part==1;
        auto& Mesh=Face?Item->Head:Item->Body;
        Mesh.bEnableCollision=false;
        Mesh.bSectionVisible=true;
        Mesh.ProcVertexBuffer.SetNum(int32(V.Vertices(Face)));
        Mesh.ProcIndexBuffer.SetNumUninitialized(int32(V.Indices(Face)));
        for (uint32 I=0;I<V.Vertices(Face);++I)
        {
            const auto P=V.Point(Face,16,I);
            const auto C=V.Colour(Face,I);
            auto& Out=Mesh.ProcVertexBuffer[I];
            Out.Position=Vec(P.Point);
            Out.Normal=Vec(P.Normal).GetSafeNormal();
            if (Out.Normal.IsNearlyZero()) Out.Normal=FVector::UpVector;
            FVector Tangent,Other;
            Out.Normal.FindBestAxisVectors(Tangent,Other);
            Out.Tangent=FProcMeshTangent(Tangent,false);
            Out.Color=FColor(C.Red,C.Green,C.Blue,C.Roughness);
            Mesh.SectionLocalBox+=Out.Position;
        }
        for (uint32 I=0;I<V.Indices(Face);++I) Mesh.ProcIndexBuffer[I]=V.At(Face,I);
    }
    return Item;
}

// Lifetime is tied to one development view. Invalid, superseded or
// unfinished outfits leave the existing crowd model available.
struct FDisplay
{
    TWeakObjectPtr<UProceduralMeshComponent> Body,Head;
    TFuture<FReady> Loading;
    FReady Worn;
    TArray<FVector> Vertices,Normals;
    TArray<FProcMeshTangent> Tangents;
    uint32 Requested=0,Session=0,Last=0;
    void Clear()
    {
        for (auto* Ptr : {&Body,&Head})
        {
            if (Ptr->IsValid()) Ptr->Get()->DestroyComponent();
            Ptr->Reset();
        }
        Loading=TFuture<FReady>();
        Worn.Reset();
        Requested=Session=Last=0;
    }
    void Visible(bool On)
    {
        if (Body.IsValid()) Body->SetVisibility(On);
        if (Head.IsValid()) Head->SetVisibility(On);
    }
    bool Install(AActor* Owner,FReady Item)
    {
        UMaterialInterface* Mat=LoadObject<UMaterialInterface>(nullptr,
            TEXT("/Game/KOOP/Generated/V4/M_V4_portrait1_Both.M_V4_portrait1_Both"));
        if (!Mat) return false;
        auto Set=[&](TWeakObjectPtr<UProceduralMeshComponent>& Target,FProcMeshSection& Data)
        {
            if (!Data.ProcVertexBuffer.Num())
            {
                if (Target.IsValid()) Target->DestroyComponent();
                Target.Reset();
                return;
            }
            if (!Target.IsValid())
            {
                Target=NewObject<UProceduralMeshComponent>(Owner);
                Owner->AddInstanceComponent(Target.Get());
                Target->SetMobility(EComponentMobility::Movable);
                Target->SetCollisionEnabled(ECollisionEnabled::NoCollision);
                Target->SetGenerateOverlapEvents(false);
                Target->SetCastShadow(true);
                Target->SetMaterial(0,Mat);
                Target->RegisterComponent();
            }
            Target->SetProcMeshSection(0,Data);
            Data=FProcMeshSection();
        };
        Set(Body,Item->Body);
        Set(Head,Item->Head);
        Worn=MoveTemp(Item);
        Last=0;
        return true;
    }
    bool Apply(AActor* Owner,const FString& Folder,const KoopLive::Frame& F)
    {
        if (Session!=F.Session)
        {
            Clear();
            Session=F.Session;
        }
        if (F.Mode!=1 || !F.Outfit) { Visible(false); return false; }
        if (Requested!=F.Outfit)
        {
            Requested=F.Outfit;
            const FString Path=FPaths::Combine(Folder,TEXT("Outfit.kwo"));
            Loading=Async(EAsyncExecution::ThreadPool,[Path,Id=Session,Revision=Requested]()
                { return ReadOutfit(Path,Id,Revision); });
        }
        if (Loading.IsValid() && Loading.IsReady())
        {
            FReady Item=Loading.Get();
            Loading=TFuture<FReady>();
            if (!Item || Item->View.Revision()!=Requested || !Install(Owner,MoveTemp(Item)))
                UE_LOG(LogTemp,Warning,TEXT("KOOP_LINK retained the shared model after an invalid outfit"));
        }
        if (!Worn || Worn->View.Revision()!=Requested || !Body.IsValid())
        {
            Visible(false);
            return false;
        }
        const auto& V=Worn->View;
        const FTransform Root(FRotator(0,F.Yaw,0),Vec(F.Player));
        const uint32 A=KoopOutfit::Pose(F),B=(A/16)*16+(A+1)%16;
        const float Alpha=A>=16 && A<32 ? float(F.Simulation%9)/9.f : FMath::Frac(F.Stride*16.f);
        if (Last!=F.Simulation)
        {
            Last=F.Simulation;
            const int32 N=int32(V.Vertices(false));
            Vertices.SetNumUninitialized(N);
            Normals.SetNumUninitialized(N);
            Tangents.SetNum(N);
            for (int32 I=0;I<N;++I)
            {
                const auto From=V.Point(false,A,I),To=V.Point(false,B,I);
                Vertices[I]=FMath::Lerp(Vec(From.Point),Vec(To.Point),double(Alpha));
                Normals[I]=FMath::Lerp(Vec(From.Normal),Vec(To.Normal),double(Alpha)).GetSafeNormal();
                if (Normals[I].IsNearlyZero()) Normals[I]=FVector::UpVector;
                FVector T,U;
                Normals[I].FindBestAxisVectors(T,U);
                Tangents[I]=FProcMeshTangent(T,false);
            }
            Body->UpdateMeshSection(0,Vertices,Normals,TArray<FVector2D>(),TArray<FColor>(),Tangents);
        }
        Body->SetWorldTransform(Root);
        if (Head.IsValid())
        {
            FTransform Pose;
            Pose.Blend(Local(V.Transform(A)),Local(V.Transform(B)),Alpha);
            Head->SetWorldTransform(Pose*Root);
        }
        Visible(true);
        return true;
    }
};
}
