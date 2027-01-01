// Карта смещения для feDisplacementMap. Не требует libc, потоков или GPU.
// Входная кривая и выходной буфер принадлежат одному экземпляру Wasm.
namespace {
using Pixel = unsigned;
static_assert(sizeof(Pixel) == 4);
constexpr unsigned capacity = 65536;
constexpr unsigned maxSide = 1024;
alignas(16) float bend[128];
alignas(16) Pixel pixels[capacity];

inline Pixel pack(int x, int y) {
    return 0xff000000u | (unsigned(128 + y) << 8) | unsigned(128 + x);
}
inline int byteDelta(double n) {
    // Та же привязка к ближайшему чётному, что у Uint8ClampedArray.
    return int(__builtin_nearbyint(n));
}
inline double slope(double distance, double radius, double bevel) {
    const double depth = (radius - distance) / bevel;
    if (depth >= 1.0) return 0;
    return bend[depth <= 0 ? 0 : unsigned(depth * 127 + 0.5)];
}
}

extern "C" float* curve() { return bend; }

extern "C" Pixel* render(unsigned width, unsigned height, double radius, double bevel) {
    if (!width || width > maxSide || !height || height > maxSide ||
        width * height > capacity || !(radius > 0 && radius * 2 <= width &&
        radius * 2 <= height && bevel > 0 && bevel <= radius)) return nullptr;

    // Для прямых сторон нормаль постоянна. Только закругления требуют
    // корня, и для всех четырёх углов достаточно рассчитать один.
    const unsigned cols = unsigned(radius + 0.5);
    const unsigned rows = cols + (2 * cols < height);
    for (unsigned y = 0; y < rows; ++y) {
        const double dy = y < cols ? radius - (y + 0.5) : 0;
        Pixel* top = pixels + y * width;
        Pixel* bottom = pixels + (height - y - 1) * width;
        for (unsigned x = 0; x < cols; ++x) {
            // По X исходный растеризатор хранит координаты в Float32Array.
            const double dx = static_cast<float>(radius - (x + 0.5));
            const double length = __builtin_sqrt(dx * dx + dy * dy);
            const double k = length > 0 ? slope(length, radius, bevel) / length : 0;
            const int red = byteDelta(k * dx);
            const int green = byteDelta(k * dy);
            const unsigned right = width - x - 1;
            top[x]        = pack( red,  green);
            top[right]    = pack(-red,  green);
            bottom[x]     = pack( red, -green);
            bottom[right] = pack(-red, -green);
        }
        const int value = byteDelta(slope(dy, radius, bevel));
        for (unsigned x = cols; x < width - cols; ++x) {
            top[x] = pack(0, value);
            bottom[x] = pack(0, -value);
        }
    }
    // Полоса посередине панели состоит из одинаковых строк.
    for (unsigned y = rows; y + rows < height; ++y)
        __builtin_memcpy(pixels + y * width, pixels + (rows - 1) * width, width * sizeof(Pixel));
    return pixels;
}
