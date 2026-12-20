#include "../Source/KOOPWorld/Public/KoopOutfit.h"
#include "../Source/KOOPWorld/Public/KoopExpression.h"
#include <cstring>
#include <fstream>
#include <iostream>
#include <iterator>
#include <limits>
#include <vector>

int main(int Argc,char** Argv)
{
    using namespace KoopOutfit;
    if (Argc!=2 && Argc!=3) return 1;
    std::ifstream Stream(Argv[1],std::ios::binary);
    std::vector<Byte> Bytes(std::istreambuf_iterator<char>(Stream),{});
    if (!Stream || Bytes.size()<sizeof(Header)) return 2;
    auto* P=Bytes.data();
    const auto Info=Read<Header>(P);
    const auto N=Bytes.size();
    View V;
    if (!V.Open(P,N,Info.Session,Info.Revision)) return 3;
    if (Argc==3)
    {
        using Motion=KoopExpression::View;
        using Shape=KoopExpression::Header;
        using Point=KoopExpression::Delta;
        std::ifstream Side(Argv[2],std::ios::binary);
        std::vector<Byte> Curves(std::istreambuf_iterator<char>(Side),{});
        Motion E;
        auto* Data=Curves.data();
        const auto Size=Curves.size();
        if (!Side || !E.Open(Data,Size,V,Info.Session) || !E.Vertices()) return 12;
        const auto H=Read<Shape>(Data);
        bool Positive=false,Negative=false,Closed=false,Joy=false;
        double Peak=0;
        for (U32 Tick=0;Tick<KoopExpression::Samples;Tick+=3)
        {
            const auto W=E.Frame(Tick);
            if (!(W==E.Frame(Tick+KoopExpression::Samples))) return 13;
            Positive|=W.W[2]>.4f;
            Negative|=W.W[2]<-.4f;
            Closed|=W.W[1]>.89f;
            Joy|=W.W[3]>.4f;
            E.Add(W,[&](const Point& D,float K)
            {
                const auto& Q=D.Point;
                const double L=std::sqrt(Q.X*Q.X+Q.Y*Q.Y+Q.Z*Q.Z)*std::abs(K);
                if (L>Peak) Peak=L;
            });
        }
        if (!Positive || !Negative || !Closed || !Joy || Peak<.25 || Peak>4.) return 14;
        if (E.Open(Data,Size-1,V,Info.Session) || E.Vertices() ||
            E.Open(Data,Size,V,Info.Session+1)) return 15;
        for (std::size_t Offset:{std::size_t(0),std::size_t(8),std::size_t(12),std::size_t(20),
                std::size_t(24),std::size_t(28),std::size_t(32),std::size_t(44),sizeof(Shape),
                sizeof(Shape)+4,sizeof(Shape)+sizeof(Point),Size-4})
        {
            const auto Old=Read<U32>(Data+Offset);
            const U32 Bad=0xffffffffu;
            std::memcpy(Data+Offset,&Bad,sizeof(U32));
            if (E.Open(Data,Size,V,Info.Session) || E.Vertices()) return 16;
            std::memcpy(Data+Offset,&Old,sizeof(U32));
        }
        if (H.First[1]-H.First[0]<2) return 17;
        std::memcpy(Data+sizeof(Shape)+sizeof(Point),Data+sizeof(Shape),sizeof(U32));
        if (E.Open(Data,Size,V,Info.Session)) return 18;
        std::cout<<"[PASS] KWE1 "<<H.Active<<" animated vertices of "<<H.Total
                 <<", "<<H.Changes<<" sparse changes, peak "<<Peak<<" cm"<<std::endl;
    }
    if (V.Indices(false)<3 || V.Vertices(false)<3 || V.Revision()!=Info.Revision) return 4;
    for (unsigned K=0;K<3;++K)
    {
        double Distance=0;
        for (U32 I=0;I<V.Vertices(false);++I)
        {
            const Position A=V.Point(false,K*16,I).Point,B=V.Point(false,K*16+7,I).Point;
            Distance+=std::abs(A.X-B.X)+std::abs(A.Y-B.Y)+std::abs(A.Z-B.Z);
        }
        if (Distance<.1) return 5;
    }
    KoopLive::Frame F{};
    F.Simulation=18;
    std::memcpy(F.Model,"kr-worker_16",13);
    if (Pose(F)!=18) return 6;
    std::memcpy(F.Model,"kr-worker_39",13);
    if (Pose(F)!=39) return 7;
    std::memset(F.Model,'x',32);
    if (Pose(F)!=16) return 8;
    if (V.Open(P,N-1,Info.Session,Info.Revision) || V.Revision() ||
        V.Open(P,N,Info.Session+1,Info.Revision) || V.Open(P,N,Info.Session,Info.Revision+1)) return 9;
    const auto Index=sizeof(Header)+sizeof(Dye)*(Info.Body+Info.Rigid);
    const auto Head=Index+sizeof(U32)*(Info.BodyIndices+Info.RigidIndices);
    const auto First=Head+sizeof(Vertex)*Info.Rigid;
    const std::size_t At[]={0,12,16,20,24,28,Index,Head,First,First+44,First+48,N-4};
    for (auto Offset : At)
    {
        U32 Old=Read<U32>(P+Offset),Bad=std::numeric_limits<U32>::max();
        std::memcpy(P+Offset,&Bad,sizeof(U32));
        if (V.Open(P,N,Info.Session,Info.Revision) || V.Revision()) return 10;
        std::memcpy(P+Offset,&Old,sizeof(U32));
    }
    std::cout<<"[PASS] 48 outfit poses, "<<Info.Body<<" moving and "<<Info.Rigid
             <<" rigid vertices. Rejected bad sizes, indices, transforms, sessions and generations."<<std::endl;
}
