#ifndef PHASE_H
#define PHASE_H

#include "option.h"
#include "pmath.h"

#define Q_ABS     16
#define Q_ARG     16
#define Q_NEUTRAL 64
#define SENS_NORM     (1.0f/512.0f)
#define INV_3         (1.0f/3.0f)
#define INV_Q_ABS     (1.0f/Q_ABS)
#define INV_Q_NEUTRAL (1.0f/Q_NEUTRAL)

#define SQRT3 1.732050808f
#define INV_SQRT3 (1.0f/SQRT3)

typedef struct PHASE {
	int32_t abs;
	int32_t arg;
	int32_t arg_div;
	int32_t neutral;
	float U;
	float V;
	float W;
} PHASE;

static inline void p_quantize(PHASE *p, int16_t u, int16_t v, int16_t w) {
	float x = 2.0f*u - v - w;
	float y = v - w;
	float neutral = u + v + w;
	x *= SENS_NORM*INV_3;
	y *= SENS_NORM*INV_SQRT3;
	neutral *= SENS_NORM*INV_3;
	//
	float abs2 = x*x + y*y;
#ifdef ENABLE_ROOT
	float abs = sqrtf(abs2);
#else
	float abs = abs2*p_rsqrt(abs2);
#endif
	p->abs = (int32_t)(Q_ABS*abs + 0.5f);
	abs = p->abs*INV_Q_ABS;
	//
	p->arg_div = (int32_t)(Q_ARG*abs + 0.5f);
	p->arg_div = p->arg_div < 1 ? 1 : p->arg_div;
	float arg = p_atan2f(y, x);
	float q_arg = 3.0f*p->arg_div;
	float d_arg = arg < 0.0f ? -0.5f : 0.5f;
	p->arg = (int32_t)(q_arg*arg*INV_PI2 + d_arg);
	float turns = p->arg;
#ifdef ENABLE_DIV
	turns /= q_arg;
#else
	turns *= p_invf(q_arg);
#endif
	//
	float d_neutral = neutral < 0.0f ? -0.5f : 0.5f;
	p->neutral = (int32_t)(Q_NEUTRAL*neutral + d_neutral);
	neutral = p->neutral*INV_Q_NEUTRAL;
	//
	p_cossinf(turns, &x, &y);
	x *= abs;
	y *= abs;
	//
	y *= SQRT3;
	p->U = neutral + x;
	p->V = neutral - (x + y)*0.5f;
	p->W = neutral - (x - y)*0.5f;
}

#endif
