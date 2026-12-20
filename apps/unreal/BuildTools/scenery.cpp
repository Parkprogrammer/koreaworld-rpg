#include "../Source/KOOPWorld/Public/KoopScenery.h"
#include "../Source/KOOPWorld/Public/KoopFrame.h"
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <iterator>
#include <limits>
#include <vector>

int main(int Argc,char** Argv)
{
    using namespace KoopScenery;
    constexpr Range Shared{},Mini{1,2,4},Ultra{1,5,12},Inspect{0,0,0};
    static_assert(!Shared.Wants(0,0,0,0,Vista) && Shared.Wants(0,0,1,-1,Streets));
    static_assert(Inspect.Wants(0,0,0,0,Streets) && !Inspect.Wants(0,0,0,-1,Streets));
    static_assert(Ultra.Wants(5,-8,17,4,Vista) && !Mini.Wants(5,-8,17,4,Vista));
    static_assert(Ultra.Offer(5,-8,5,-8,District,Vista) && Ultra.Offer(5,-8,5,-8,Streets,District));
    static_assert(!Ultra.Offer(5,-8,5,-8,District,Streets));
    static_assert(Ultra.Offer(5,-8,7,-8,District,Streets));
    static_assert(!Ultra.Offer(-41,449,5,-8,Streets,Empty));
    static_assert(!Ultra.Wants(0,0,0,std::numeric_limits<int>::min(),Streets));
    static_assert(Range::Rank(5,-8,5,-8,Vista)<Range::Rank(5,-8,5,-7,Streets));
    // A batch may finish before or after a move. No incoming order can
    // lower a tier that is still in range, even on an exact tile boundary.
    int States=0;
    for (const auto Limits : {Shared,Mini,Range{1,3,8},Ultra,Range{14,3,8}})
        for (int X=-15;X<=15;++X) for (int Z=-15;Z<=15;++Z)
            for (int First=1;First<=3;++First)
            {
                int Resident=0;
                for (int I=0;I<6;++I)
                {
                    const int Level=(First+I)%3+1;
                    if (Limits.Offer(0,0,X,Z,Level,Resident)) Resident=Level;
                }
                int Best=0;
                for (int Level=1;Level<=3;++Level)
                    if (Limits.Wants(0,0,X,Z,Level)) Best=Level;
                if (Best!=Resident) return 2;
                ++States;
            }
    if (Argc<4 || (Argc-1)%3) return 3;
    std::size_t Triangles=0,Vertices=0;
    for (int I=1;I<Argc;I+=3)
    {
        const int X=std::atoi(Argv[I]),Z=std::atoi(Argv[I+1]);
        std::ifstream File(Argv[I+2],std::ios::binary);
        std::vector<std::uint8_t> Data(std::istreambuf_iterator<char>(File),{});
        KoopLive::Tile Tile;
        if (!Tile.Open(Data.data(),Data.size(),X,Z)) return 4;
        int Ground=0;
        Tile.Each([&](KoopLive::Surface Type,const KoopGeometry::View& View)
        {
            if (Type==KoopLive::Surface::Terrain) ++Ground;
            Triangles+=View.Indices/3;
            Vertices+=View.Vertices;
        });
        if (Ground!=1 || Tile.Open(Data.data(),Data.size(),X-1,Z) ||
            Tile.Open(Data.data(),Data.size()-1,X,Z)) return 5;
        Data[16]=255;
        if (Tile.Open(Data.data(),Data.size(),X,Z)) return 6;
    }
    std::cout<<"Scenery states "<<States<<", vertices "<<Vertices<<", triangles "<<Triangles<<"\n";
    return 0;
}
