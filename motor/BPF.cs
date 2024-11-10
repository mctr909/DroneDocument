/*
$$\begin{aligned}
	&e_1^2 = e_2^2 = -1,\ I = e_1e_2 \\
	&\omega,q \in \mathbb{R} \\
	&q_h = \sqrt{1-\frac{1}{4q^2}} \\
	&v_e = \frac{1}{2q\omega}e_1 + \frac{q_h}{\omega}e_2 \\
	&P = -\frac{\omega}{q} + \frac{\omega}{2q^2q_h}I \\
	&\Omega = -\frac{\omega}{2q} + \omega q_h I \\
	&W = e^{\Omega\Delta t}
\end{aligned}$$
$$\begin{aligned}
	&s_n,x_{n,1},x_{n,2} \in \mathbb{R} \\
	&v_s = s_n v_e \\
	&x_n = x_{n,1}e_1 + x_{n,2}e_2 \\
	&x_{n+1} = W\left(x_n + v_s\right) - v_s \\
	&y = P x_{n+1}
\end{aligned}$$
*/

struct Bank {
	#region 定数
	public float Ve_1;
	public float Ve_2;
	public float W_0;
	public float W_12;
	public float P_1;
	public float P_2;
	public float Damp;
	#endregion

	#region 状態変数
	public float Vl_1;
	public float Vl_2;
	public float L_MeanSquare;
	public float Vr_1;
	public float Vr_2;
	public float R_MeanSquare;
	#endregion

	public void Setup(float omega, float q, float deltaTime) {
		var q_h = MathF.Sqrt(1.0f - 1.0f / (4.0f*q*q));
		Ve_1 = 1.0f / (2.0f*q*omega);
		Ve_2 = q_h / omega;
		P_1 = -omega / q;
		P_2 = omega / (2.0f*q*q*q_h);
		var alpha = -omega / (2.0f*q);
		var beta = omega*q_h;
		var scale = MathF.Exp(alpha*deltaTime);
		W_0 = scale*MathF.Cos(beta*deltaTime);
		W_12 = scale*MathF.Sin(beta*deltaTime);
		Damp = 1.0f - MathF.Exp(-omega*deltaTime);
	}
}

class Spectrum {
	public readonly Bank[] Banks;

	public Spectrum(int sampleRate, int octDiv, float baseFreq) {
		if (sampleRate <= 0)
			throw new ArgumentOutOfRangeException(nameof(sampleRate));
		if (octDiv <= 0)
			throw new ArgumentOutOfRangeException(nameof(octDiv));
		if (!float.IsFinite(baseFreq) || baseFreq <= 0.0f)
			throw new ArgumentOutOfRangeException(nameof(baseFreq));
		if (baseFreq >= 0.45f*sampleRate)
			throw new ArgumentOutOfRangeException(nameof(baseFreq));
		var octCount = MathF.Log(0.45f*sampleRate / baseFreq, 2.0f);
		var bankCount = (int)(octDiv*octCount);
		Banks = new Bank[bankCount];
		var q = 1.0f / (MathF.Pow(2.0f, 1.0f / octDiv) - 1.0f);
		for (int i = 0; i < bankCount; i++) {
			var omega = 2.0f*MathF.PI*baseFreq*MathF.Pow(2.0f, (float)i / octDiv);
			Banks[i].Setup(omega, q, 1.0f / sampleRate);
		}
	}

	public void StepMono(float[] input) {
		for (int ixB = 0; ixB < Banks.Length; ixB++) {
			ref var b = ref Banks[ixB];
			var ve_1 = b.Ve_1;
			var ve_2 = b.Ve_2;
			var w_0 = b.W_0;
			var w_12 = b.W_12;
			var p_1 = b.P_1;
			var p_2 = b.P_2;
			var damp = b.Damp;
			var vx_1 = b.Vl_1;
			var vx_2 = b.Vl_2;
			var y_ms = b.L_MeanSquare;
			for (int ixS = 0; ixS < input.Length; ixS++) {
				float vs_1, vs_2;
				float vt_1, vt_2;
				float y_1, y_2;
				vs_1 = input[ixS]*ve_1;
				vs_2 = input[ixS]*ve_2;
				vt_1 = vx_1 + vs_1;
				vt_2 = vx_2 + vs_2;
				vx_1 = w_0 *vt_1 - w_12*vt_2 - vs_1;
				vx_2 = w_12*vt_1 + w_0 *vt_2 - vs_2;
				y_1 = p_1*vx_1 - p_2*vx_2;
				y_2 = p_1*vx_2 + p_2*vx_1;
				y_ms += (y_1*y_1 + y_2*y_2 - y_ms)*damp;
			}
			b.Vl_1 = vx_1;
			b.Vl_2 = vx_2;
			b.L_MeanSquare = y_ms;
			b.Vr_1 = vx_1;
			b.Vr_2 = vx_2;
			b.R_MeanSquare = y_ms;
		}
	}

	public void StepStereo(float[] input) {
		for (int ixB = 0; ixB < Banks.Length; ixB++) {
			ref var b = ref Banks[ixB];
			var ve_1 = b.Ve_1;
			var ve_2 = b.Ve_2;
			var w_0 = b.W_0;
			var w_12 = b.W_12;
			var p_1 = b.P_1;
			var p_2 = b.P_2;
			var damp = b.Damp;
			var vl_1 = b.Vl_1;
			var vl_2 = b.Vl_2;
			var l_ms = b.L_MeanSquare;
			var vr_1 = b.Vr_1;
			var vr_2 = b.Vr_2;
			var r_ms = b.R_MeanSquare;
			for (int ixS = 0; ixS < input.Length; ixS += 2) {
				float vs_1, vs_2;
				float vt_1, vt_2;
				float y_1, y_2;
				// 左
				vs_1 = input[ixS]*ve_1;
				vs_2 = input[ixS]*ve_2;
				vt_1 = vl_1 + vs_1;
				vt_2 = vl_2 + vs_2;
				vl_1 = w_0 *vt_1 - w_12*vt_2 - vs_1;
				vl_2 = w_12*vt_1 + w_0 *vt_2 - vs_2;
				y_1 = p_1*vl_1 - p_2*vl_2;
				y_2 = p_1*vl_2 + p_2*vl_1;
				l_ms += (y_1*y_1 + y_2*y_2 - l_ms)*damp;
				// 右
				vs_1 = input[ixS + 1]*ve_1;
				vs_2 = input[ixS + 1]*ve_2;
				vt_1 = vr_1 + vs_1;
				vt_2 = vr_2 + vs_2;
				vr_1 = w_0 *vt_1 - w_12*vt_2 - vs_1;
				vr_2 = w_12*vt_1 + w_0 *vt_2 - vs_2;
				y_1 = p_1*vr_1 - p_2*vr_2;
				y_2 = p_1*vr_2 + p_2*vr_1;
				r_ms += (y_1*y_1 + y_2*y_2 - r_ms)*damp;
			}
			b.Vl_1 = vl_1;
			b.Vl_2 = vl_2;
			b.L_MeanSquare = l_ms;
			b.Vr_1 = vr_1;
			b.Vr_2 = vr_2;
			b.R_MeanSquare = r_ms;
		}
	}
}
