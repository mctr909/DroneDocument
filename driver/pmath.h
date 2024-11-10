#ifndef PMATH_H
#define PMATH_H

#include <stdint.h>
#include <stdbool.h>
#include <string.h>
#include <math.h>

#include "option.h"

#define PI_2 1.570796327f
#define PI   3.141592654f
#define PI2  6.283185307f
#define INV_PI2 (1.0f/PI2)

static inline float p_invf(float x) {
	const uint32_t MAGIC = 0x7EF127EAu;
	float ax = fabsf(x);
	ax = (ax < 1e-31f) ? 1e-31f : ax;
	uint32_t i;
	float f;
	memcpy(&i, &ax, sizeof(uint32_t));
	i = MAGIC - i;
	memcpy(&f, &i, sizeof(float));
	/* 反復 */
	f *= 2.0f - ax*f;
	f *= 2.0f - ax*f;
	return (x < 0.0f) ? -f : f;
}

static inline float p_rsqrt(float x) {
	const uint32_t MAGIC = 0x5F375A86u;
	const float ax = (x < 1e-31f) ? 1e-31f : x;
	const float hx = 0.5f*ax;
	uint32_t i;
	float f;
	memcpy(&i, &ax, sizeof(uint32_t));
	i = MAGIC - (i >> 1);
	memcpy(&f, &i, sizeof(float));
	/* 反復 */
	f *= 1.5f - hx*f*f;
	f *= 1.5f - hx*f*f;
	return f;
}

static inline void p_cossinf(float turns, float *x, float *y) {
	turns += 0.125f;
	turns -= (int32_t)turns;
	turns += (turns < 0.0f) ? 1.0f : 0.0f;
	int32_t quarter = (int32_t)(4.0f*turns) & 3;
	turns -= 0.25f*quarter + 0.125f;
	//
	float t1 = PI2*turns;
	float t2 = t1*t1;
	float d = ((t2 + 23.921942f)*t2 + 719.99552f)*t2 + 14400.0f;
	float c = ((263.96696f - 1.0990936f*t2)*t2 - 6480.0089f)*t2 + 14400.0f;
	float s = ((t2 - 69.942381f)*t2 + 599.49834f)*t1*24.020083f;
#ifdef ENABLE_DIV
	d = 1.0f / d;
#else
	d = p_invf(d);
#endif
	c *= d;
	s *= d;
	//
	bool swap = (quarter == 1) | (quarter == 3);
	bool sign = (quarter == 2) | (quarter == 3);
	*x = swap ? -s : c;
	*x = sign ? (-*x) : (*x);
	*y = swap ? c : s;
	*y = sign ? (-*y) : (*y);
}

static inline float p_atan2f(float y, float x) {
	float abs_x = fabsf(x);
	float abs_y = fabsf(y);
	bool swap = abs_x < abs_y;
	float t2 = swap ? abs_y : abs_x;
	float t1 = swap ? abs_x : abs_y;
	bool err = (abs_x + abs_y) < 1e-12f;
	t2 = err ? 1.0f : t2;
	t1 = err ? 0.0f : t1;
	//
#ifdef ENABLE_DIV
	t1 /= t2;
#else
	t1 *= p_invf(t2);
#endif
	t2 = t1*t1;
	float d = (0.17300697f*t2 + 0.99352709f)*t2 + 1.0f;
	float a = ((0.04134233f*t2 + 0.66025262f)*t2 + 0.99999799f)*t1;
#ifdef ENABLE_DIV
	a /= d;
#else
	a *= p_invf(d);
#endif
	//
	t1 = PI_2 - a;
	a = swap ? t1 : a;
	t2 = PI - a;
	a = (x < 0.0f) ? t2 : a;
	return (y < 0.0f) ? -a : a;
}

#endif
