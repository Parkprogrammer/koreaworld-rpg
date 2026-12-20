#pragma once

#include "KoopFrame.h"

// Local development only. A KXL1 envelope keeps an exact KWF4 as its first
// payload. Each following block is optional, tagged and bounded. No paths,
// commands, pointers, account identifiers or persistent simulation state.
namespace KoopLayers
{
using KoopLive::Byte;
using KoopLive::U32;

// Advertise only features that can be consumed by this renderer. A new
// feature does not require a protocol revision or an unrelated asset pack.
enum Feature : U32 { MotionData=1u, LightSchedules=2u, WeatherData=4u };
inline U32 Supported(bool HasRig)
{
    return LightSchedules | WeatherData | (HasRig ? MotionData : 0u);
}
struct Gait
{
    U32 Index;
    float Phase,From;
    U32 Next;
    float Weight;
};
static_assert(sizeof(Gait)==20,"Unexpected gait packing");
inline U32 NextRow(U32 Row)
{
    const U32 Count=Row<16 || Row>=32 ? 16 : 4;
    return Row-Row%Count+(Row+1)%Count;
}
inline bool Split(const char* Name,U32& Length,U32& Row)
{
    // Names validated and NUL terminated by Packet::Open.
    const char* P=std::strrchr(Name,'_');
    if (!P || P==Name || P[1]<'0' || P[1]>'9') return false;
    Length=U32(P-Name);
    Row=U32(P[1]-'0');
    if (P[2])
    {
        if (!Row || P[2]<'0' || P[2]>'9' || P[3]) return false;
        Row=10*Row+U32(P[2]-'0');
    }
    return Row<48;
}

struct Air
{
    float Density,Opacity,Film,Falling,Frost,Flash,Dust,Yellow,North,East;
    bool Valid(const KoopLive::Frame& F) const
    {
        return !F.Inside && (!Density || F.Weather==2 || F.Weather==3) &&
            KoopLive::Level(Density) && KoopLive::Level(Opacity) &&
            KoopLive::Level(Film) && KoopLive::Level(Falling) &&
            KoopLive::Level(Frost) && KoopLive::Level(Flash) &&
            KoopLive::Level(Dust) && (Yellow==0 || Yellow==1) &&
            North>=-256 && North<=256 && East>=-256 && East<=256;
    }
};
static_assert(sizeof(Air)==40,"Unexpected weather packing");

struct Frame
{
    KoopLive::Packet Base;
    // Default matches the original constant evening estimate on KWF4.
    float Rates[4]={.36f,0.f,.36f,.36f};
    Air Atmosphere{};
    bool HasAir=false;
    const Byte* Motion=nullptr;
    U32 Count=0;

    Gait At(U32 I) const
    {
        Gait G{};
        if (Motion && I<Count) std::memcpy(&G,Motion+std::size_t(I)*sizeof(G),sizeof(G));
        return G;
    }
    bool Open(const Byte* Data,std::size_t Size)
    {
        *this=Frame{};
        if (!Data || Size>8u*1024*1024 || Size<16) return false;
        if (!std::memcmp(Data,"KWF4",4)) return Base.Open(Data,Size);
        if (std::memcmp(Data,"KXL1",4)) return false;
        U32 Words[4];
        std::memcpy(Words,Data,sizeof(Words));
        const U32 Length=Words[1],N=Words[2];
        Frame Result;
        if (Length>Size-16 || !N || N>8 || Words[3] || !Result.Base.Open(Data+16,Length)) return false;
        std::size_t Cursor=16+Length;
        U32 Seen[8]{};
        for (U32 K=0;K<N;++K)
        {
            if (Size-Cursor<8) return false;
            const auto* Tag=Data+Cursor;
            for (int J=0;J<4;++J)
                if (!(Tag[J]>='A' && Tag[J]<='Z') && !(J && Tag[J]>='0' && Tag[J]<='9')) return false;
            U32 Bytes;
            std::memcpy(&Seen[K],Tag,4);
            std::memcpy(&Bytes,Tag+4,4);
            for (U32 J=0;J<K;++J) if (Seen[J]==Seen[K]) return false;
            Cursor+=8;
            if (!Bytes || Bytes>524288 || Bytes>Size-Cursor) return false;
            if (!std::memcmp(Tag,"WIN1",4))
            {
                if (Bytes!=sizeof(Result.Rates)) return false;
                std::memcpy(Result.Rates,Data+Cursor,Bytes);
                for (const float Rate:Result.Rates) if (!KoopLive::Level(Rate)) return false;
            }
            else if (!std::memcmp(Tag,"ATM1",4))
            {
                if (Bytes!=sizeof(Air)) return false;
                std::memcpy(&Result.Atmosphere,Data+Cursor,Bytes);
                if (!Result.Atmosphere.Valid(Result.Base.State)) return false;
                Result.HasAir=true;
            }
            else if (!std::memcmp(Tag,"GAI1",4))
            {
                if (Bytes%sizeof(Gait)) return false;
                Result.Motion=Data+Cursor;
                Result.Count=Bytes/sizeof(Gait);
                if (Result.Count>Result.Base.State.Count) return false;
                U32 Last=0;
                for (U32 I=0;I<Result.Count;++I)
                {
                    const auto G=Result.At(I);
                    if (G.Index>=Result.Base.State.Count || (I && G.Index<=Last) ||
                        !KoopLive::Level(G.Phase) || !(G.From>=0 && G.From<48) ||
                        G.Next>=48 || !KoopLive::Level(G.Weight) ||
                        (G.Weight ? G.Next!=NextRow(U32(G.From)) : G.Next || G.From)) return false;
                    const auto A=Result.Base.At(G.Index);
                    U32 L,R;
                    if (A.Type!=1 || !Split(A.Model,L,R)) return false;
                    Last=G.Index;
                }
            }
            Cursor+=Bytes;
        }
        if (Cursor!=Size) return false;
        *this=Result;
        return true;
    }
};
}
