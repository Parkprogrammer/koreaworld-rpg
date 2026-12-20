#pragma once
#include <algorithm>

namespace KoopArc
{
    // Interpolate two consecutive contacts. The time and distance come from
    // the shared process. Gravity is in cm/s^2 here.
    inline double Rise(double Duration, double Age, double Gravity)
    {
        const double T = std::clamp(Age, 0.0, Duration);
        return 0.5 * Gravity * T * (Duration - T);
    }
}
