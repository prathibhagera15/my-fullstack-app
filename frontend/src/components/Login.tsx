import { useState } from "react";
import axios from "axios";
import request from "../utils/request";
import { login } from "../constants.tsx/apiEndpoints";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await request(login(), {
        method: "POST",
        // data: {
        //   email,
        //   password,
        // },
        data: {
          email: email.trim().toLowerCase(),
          password: password,
        },
      });

      console.log("Login successful:", response);

      // Store login information
      sessionStorage.setItem("token", response.token);
      sessionStorage.setItem("user", JSON.stringify(response.user));
      // Redirect users based on their role.
      if (response.user.role === "admin") {
        navigate("/admin/dashboard");
      } else if (response.user.role === "customer") {
        navigate("/dashboard");
      } else if (response.user.role === "professional") {
        navigate("/professional/dashboard");
      } else {
        setError("Invalid user role. Please contact support.");
      }
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        setError(
          error.response?.data?.message || "Login failed. Please try again.",
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D1D] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#111A30] border border-slate-700 rounded-2xl shadow-2xl p-8">
        {/* Logo and Heading */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-3">
            <span className="text-white text-2xl font-bold">G</span>
          </div>

          <h1 className="text-2xl font-bold text-white">Welcome to GharApp</h1>

          <p className="text-slate-400 text-sm mt-2">
            Sign in to continue to your account
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm text-slate-300 mb-2">
              Email Address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className="w-full bg-[#080D1D] border border-slate-700 rounded-lg px-4 py-3 text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-2">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="w-full bg-[#080D1D] border border-slate-700 rounded-lg px-4 py-3 pr-20 text-white outline-none focus:border-blue-500"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-sm text-blue-400"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="flex justify-between items-center text-sm">
            <label className="flex items-center gap-2 text-slate-400">
              <input type="checkbox" className="accent-blue-600" />
              Remember me
            </label>

            <button type="button" className="text-blue-400 hover:text-blue-300">
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-500 hover:to-blue-400 text-white font-semibold py-3 rounded-lg transition"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
        </form>
        <p className="text-gray-400 text-center mt-6 text-sm">
          Don't have an account?{" "}
          <Link
            to="/register"
            className="text-indigo-400 hover:text-indigo-300 font-semibold"
          >
            Create an account
          </Link>
        </p>
        <p className="text-center text-slate-500 text-xs mt-8">
          © 2026 GharApp. All rights reserved.
        </p>
      </div>
    </div>
  );
}

export default Login;
