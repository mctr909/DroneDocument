/**
 * ロータークラス
 */
class Rotor {
	static #PI_2 = 0.5*Math.PI;

	#_s  = 1.0;
	#_23 = 0.0;
	#_31 = 0.0;
	#_12 = 0.0;

	/**
	 * @param {Rotor} r
	 * @param {number} _s
	 * @param {number} _23
	 * @param {number} _31
	 * @param {number} _12
	 */
	static set(r, _s, _23, _31, _12) {
		const norm = Math.hypot(_s, _23, _31, _12);
		if (norm < 1e-12) {
			r.#_s  = 1.0;
			r.#_23 = 0.0;
			r.#_31 = 0.0;
			r.#_12 = 0.0;
		} else {
			let inv_norm = 1.0/norm;
			r.#_s  = _s*inv_norm;
			r.#_23 = _23*inv_norm;
			r.#_31 = _31*inv_norm;
			r.#_12 = _12*inv_norm;
		}
	}

	/**
	 * @param {Rotor} r $R=e^{B\theta}$
	 * @param {number[]} b $B$
	 * @param {number} theta $\theta$ 角速度からローターを作る際は$\theta = \frac{\Delta t}{2}$
	 */
	static exp(r, b, theta=0) {
		/*
		$$\begin{aligned}
			&\text{指数写像} \\
			&e_ie_j + e_je_i = 0\quad(i \neq j) \\
			&e_1^2 = e_2^2 = e_3^2 = -1 \\
			&b_{23},b_{31},b_{12} \in \mathbb{R}\\
			&B = b_{23}e_2e_3 + b_{31}e_3e_1 + b_{12}e_1e_2 \\
			&B^2 = -\left(b_{23}^2 + b_{31}^2 + b_{12}^2\right) \\
			&\left(e_1,e_2,e_3\text{から3面を作れ、交差項において必ず基底1つを共有するため反交換関係により交差項が消える}\right) \\
			&\omega^2 = b_{23}^2 + b_{31}^2 + b_{12}^2 \\
			&\therefore B^2 = -\omega^2 \Longrightarrow \mathrm{\widehat{B}} = \frac{B}{\omega}\quad\left(\mathrm{\widehat{B}}^2 = -1\right) \\
			&\therefore R = e^{\textstyle{\mathrm{\widehat{B}}x}} = \cos{x} + \mathrm{\widehat{B}}\sin{x}\quad\left(x = \omega\theta\right) 
		\end{aligned}$$
		$$\begin{aligned}
			&x = \omega\theta,\mathrm{\widehat{B}} = \frac{B}{\omega}\text{なので} \\
			&\textstyle\mathrm{\widehat{B}}\sin{x} \Longrightarrow B\theta\cfrac{\sin{x}}{x}\quad\left(x\text{が括り出せ}\omega\text{による正規化が不要になる}\right)
		\end{aligned}$$
		$$\begin{aligned}
			&\text{ケイリー変換と}\tan{\frac{x}{2}}\text{の[5,4]パデ近似、ノルム保存のための近似} \\
			&e^{ix}=\frac{1+it}{1-it}\quad\left(t=\tan{\frac{x}{2}}\approx\frac{x}{30}\frac{x^4 - 420x^2 + 15120}{x^4 - 112x^2 + 1008}\right) \\
			&\sin{x}\text{の項については分子の}x\text{の次数を1つ落として}\frac{\sin{x}}{x}\text{へ変形する} \\
		\end{aligned}$$
		*/
		const omega2 = b[0]*b[0] + b[1]*b[1] + b[2]*b[2];
		const x2 = omega2*theta*theta;
		let d = (((( x2 +   60.0)*x2 +   5040.0)*x2 +   403200.0)*x2 +  25401600.0)*x2 + 914457600.0;
		let c = ((((-x2 + 1740.0)*x2 - 408240.0)*x2 + 25804800.0)*x2 - 431827200.0)*x2 + 914457600.0;
		let s = (((( x2 -  532.0)*x2 +  63168.0)*x2 -  2116800.0)*x2 +  15240960.0)*theta*60.0;
		d = 1.0/d;
		c *= d;
		s *= d;
		r.#_s = c;
		r.#_23 = s*b[0];
		r.#_31 = s*b[1];
		r.#_12 = s*b[2];
	}

	/**
	 * @param {number[]} b $B=\widehat{<R>_2}\mathrm{atan2}{(\|<R>_2\|, <R>_0)}$
	 * @param {Rotor} r $R$
	 */
	static ln(b, r) {
		/*
		$$\begin{aligned}
			&\text{対数写像} \\
			&e_ie_j + e_je_i = 0\quad(i \neq j) \\
			&e_1^2 = e_2^2 = e_3^2 = -1 \\
			&r_s,r_{23},r_{31},r_{12} \in \mathbb{R} \\
			&R = r_s + r_1e_2e_3 + r_2e_3e_1 + r_3e_1e_2 \\
			&B = R - r_s \\
			&\mathrm{\widehat{B}} = \frac{B}{\|B\|}\quad\left(\mathrm{\widehat{B}}^2 = -1\right) \\
			&\therefore \ln{R} = \mathrm{\widehat{B}}\mathrm{atan2}{(\|B\|,r_s)} \\
			&\left(\frac{B}{\|B\|}\mathrm{atan2}{(\|B\|,r_s)}\text{における}\|B\|\rightarrow0\text{を判断し}B\frac{\sin^{-1}{\|B\|}}{\|B\|}\text{の近似へ変形する}\right) \\
		\end{aligned}$$
		*/
		const reverse = r.#_s < 0.0 ? -1.0 : 1.0;
		const b_23 = reverse*r.#_23;
		const b_31 = reverse*r.#_31;
		const b_12 = reverse*r.#_12;
		const b_norm2 = b_23*b_23 + b_31*b_31 + b_12*b_12;
		const x = reverse*r.#_s;
		const y = Math.sqrt(b_norm2);

		/* $\mathrm{atan2}{(y,x)}\text{の近似}$ */
		let atan2;
		{
			const swap = x < y;
			let t2 = swap ? y : x;
			let t1 = swap ? x : y;
			t1 /= t2;
			t2 = t1*t1;
			let d = (0.17300697*t2 + 0.99352709)*t2 + 1.0;
			atan2 = ((0.04134233*t2 + 0.66025262)*t2 + 0.99999799)*t1;
			atan2 /= d;
			t1 = Rotor.#PI_2 - atan2;
			atan2 = swap ? t1 : atan2;
		}

		const y_range1 = (y >= 1e-9) ? 1.0 : 0.0;
		const y_range2 = 1.0 - y_range1;
		let k = y_range1*atan2/(y + y_range2);

		/* $\sin^{-1}(y)/y\text{の近似}$ */
		k += ((1.0/6.0)*b_norm2 + 1.0)*y_range2;

		b[0] = k*b_23;
		b[1] = k*b_31;
		b[2] = k*b_12;
	}

	/**
	 * @param {Rotor} r1 $R_{n+1} = \Delta R R_n$
	 * @param {Rotor} dr $\Delta R$
	 * @param {Rotor} r0 $R_n$
	 */
	static mul(r1, dr, r0) {
		/* $R_{n+1} = \Delta R R_n$ */
		const _s  = dr.#_s*r0.#_s  - dr.#_23*r0.#_23 - dr.#_31*r0.#_31 - dr.#_12*r0.#_12;
		const _23 = dr.#_s*r0.#_23 + dr.#_23*r0.#_s  + dr.#_31*r0.#_12 - dr.#_12*r0.#_31;
		const _31 = dr.#_s*r0.#_31 - dr.#_23*r0.#_12 + dr.#_31*r0.#_s  + dr.#_12*r0.#_23;
		const _12 = dr.#_s*r0.#_12 + dr.#_23*r0.#_31 - dr.#_31*r0.#_23 + dr.#_12*r0.#_s;
		/* 正規化 */
		/* $1/\|R_{n+1}\|\text{の近似}$ */
		const norm2 = _s*_s + _23*_23 + _31*_31 + _12*_12;
		let inv_norm = 1.5 - 0.5*norm2;
		inv_norm *= 1.5 - 0.5*norm2*inv_norm*inv_norm;
		r1.#_s  = _s*inv_norm;
		r1.#_23 = _23*inv_norm;
		r1.#_31 = _31*inv_norm;
		r1.#_12 = _12*inv_norm;
	}

	/**
	 * @param {Rotor} dr $\Delta R = R_b\widetilde{R_a}$
	 * @param {Rotor} rb $R_b$
	 * @param {Rotor} ra $R_a$
	 */
	static delta(dr, rb, ra) {
		/* $\Delta R = R_b\widetilde{R_a}$ */
		const _s  =  rb.#_s*ra.#_s  + rb.#_23*ra.#_23 + rb.#_31*ra.#_31 + rb.#_12*ra.#_12;
		const _23 = -rb.#_s*ra.#_23 + rb.#_23*ra.#_s  - rb.#_31*ra.#_12 + rb.#_12*ra.#_31;
		const _31 = -rb.#_s*ra.#_31 + rb.#_23*ra.#_12 + rb.#_31*ra.#_s  - rb.#_12*ra.#_23;
		const _12 = -rb.#_s*ra.#_12 - rb.#_23*ra.#_31 + rb.#_31*ra.#_23 + rb.#_12*ra.#_s;
		/* 正規化 */
		/* $1/\|\Delta R\|\text{の近似}$ */
		const norm2 = _s*_s + _23*_23 + _31*_31 + _12*_12;
		let inv_norm = 1.5 - 0.5*norm2;
		inv_norm *= 1.5 - 0.5*norm2*inv_norm*inv_norm;
		dr.#_s  = _s*inv_norm;
		dr.#_23 = _23*inv_norm;
		dr.#_31 = _31*inv_norm;
		dr.#_12 = _12*inv_norm;
	}

	/**
	 * @param {Rotor} r $R=e^{t\ln{\Delta R}}R_a\quad\left(\Delta R = R_b\widetilde{R_a}\right)$
	 * @param {Rotor} rb $R_b$
	 * @param {Rotor} ra $R_a$
	 * @param {number} t
	 * @param {number[]} temp
	 */
	static slerp(r, rb, ra, t, temp) {
		Rotor.delta(r, rb, ra);
		Rotor.ln(temp, r);
		Rotor.exp(r, temp, t);
		Rotor.mul(r, r, ra);
	}

	/**
	 *\begin{aligned}
	 *	e_ie_j + e_je_i = 0\quad(i \neq j) \\
	 *	e_1^2 = e_2^2 = e_3^2 = -1 \\
	 *	v_1,v_2,v_3 \in \mathbb{R} \\
	 *	r_s,r_{23},r_{31},r_{12} \in \mathbb{R} \\
	 *	v = v_1e_1 + v_2e_2 + v_3e_3 \\
	 *	R = r_s + r_{23}e_2e_3 + r_{31}e_3e_1 + r_{12}e_1e_2 \\
	 *	A = Rv\widetilde{R}
	 *\end{aligned}
	 * @param {Float32Array} a $A$ 4x4行列(列優先)
	 * @param {Rotor} r ローター $R$
	 */
	static setM44(a, r) {
		// 対角成分
		const r2_s  = r.#_s  * r.#_s;
		const r2_23 = r.#_23 * r.#_23;
		const r2_31 = r.#_31 * r.#_31;
		const r2_12 = r.#_12 * r.#_12;
		// 反対称成分
		const _s_23 = 2.0 * r.#_s * r.#_23;
		const _s_31 = 2.0 * r.#_s * r.#_31;
		const _s_12 = 2.0 * r.#_s * r.#_12;
		// 対称成分
		const _12_23 = 2.0 * r.#_12 * r.#_23;
		const _12_31 = 2.0 * r.#_12 * r.#_31;
		const _23_31 = 2.0 * r.#_23 * r.#_31;
		// 4x4行列(列優先)に変換
		// $R(e_1)\widetilde{R}$
		a[0]  = r2_s + r2_23 - r2_31 - r2_12;
		a[1]  = _23_31 + _s_12;
		a[2]  = _12_23 - _s_31;
		a[3]  = 0.0;
		// $R(e_2)\widetilde{R}$
		a[4]  = _23_31 - _s_12;
		a[5]  = r2_s - r2_23 + r2_31 - r2_12;
		a[6]  = _12_31 + _s_23;
		a[7]  = 0.0;
		// $R(e_3)\widetilde{R}$
		a[8]  = _12_23 + _s_31;
		a[9]  = _12_31 - _s_23;
		a[10] = r2_s - r2_23 - r2_31 + r2_12;
		a[11] = 0.0;
		// 並進部
		a[12] = 0.0;
		a[13] = 0.0;
		a[14] = 0.0;
		a[15] = 1.0;
	}
}
