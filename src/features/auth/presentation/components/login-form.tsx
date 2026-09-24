/** Merender form login, memvalidasi kredensial, dan meneruskan proses autentikasi ke auth context. */
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserRound, Lock, EyeOff, Eye, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { z } from "zod";
import { UnemLogo } from "@/components/organisms/svg-resource/unem-logo/UnemLogo";
import { useThemeStore } from "@/store/theme-store";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "../auth-context";
import { HtmlBackground } from "./animated";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export function LoginForm() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const { theme, toggleTheme } = useThemeStore();
  const isDark = theme === "dark";

  const form = useForm({
    defaultValues: {
      username: "",
      password: "",
    },
    onSubmit: async ({ value }) => {
      setIsLoading(true);
      setLoginError(null);

      try {
        await auth.login({
          username: value.username,
          password: value.password,
        });
        await navigate({ to: "/", replace: true });
      } catch (error: unknown) {
        const message =
          (error as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          (error as Error)?.message ??
          "Login failed. Please check your credentials.";
        setLoginError(message);
      } finally {
        setIsLoading(false);
      }
    },
  });

  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#141414] font-sans">
      <HtmlBackground />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={toggleTheme}
        aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
        title={isDark ? "Switch to light theme" : "Switch to dark theme"}
        className="text-general-foreground hover:bg-general-accent/80 hover:text-general-accent-foreground absolute top-6 right-6 z-10 h-10 w-10 cursor-pointer rounded-lg"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </Button>

      <div className="relative z-10 w-full max-w-[460px] px-6">
        {/* Form Container */}
        <div className="space-y-3 rounded-[16px] bg-transparent p-6">
          {/* Brand Identity */}
          <div className="mt-8 flex items-center justify-center">
            <div className="flex items-center gap-4">
              <img
                src="/assets/images/logo-telkomsel.png"
                alt="Telkomsel Logo"
                className="h-10 w-auto object-contain"
              />
              {/* Horizontal */}
              <div className="flex flex-col">
                <UnemLogo />
                <div className="text-general-muted-foreground flex items-center gap-2">
                  <span className="text-[14px] font-medium">Network Management</span>
                </div>
              </div>
            </div>
          </div>

          {/* Header */}
          <div className="space-y-2 text-center">
            <h1 className="text-general-foreground text-[20px] leading-[28px] font-semibold">
              Log In to your Account
            </h1>
            <p className="text-general-muted-foreground text-[14px] leading-[20px]">
              Enter your username and password.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              form.handleSubmit();
            }}
            className="space-y-5"
          >
            {/* Username Field */}
            <form.Field
              name="username"
              validators={{
                onChange: ({ value }: { value: string }) => {
                  const result = loginSchema.shape.username.safeParse(value);
                  return result.success ? undefined : result.error.issues[0].message;
                },
              }}
            >
              {(field) => (
                <div className="space-y-1">
                  <Label
                    htmlFor={field.name}
                    className="text-general-foreground flex items-center gap-0.5 text-[14px] font-medium"
                  >
                    Username <span className="text-[#DC2626]">*</span>
                  </Label>
                  <div className="relative">
                    <div className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400">
                      <UserRound size={20} strokeWidth={1.5} />
                    </div>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      type="text"
                      placeholder="Enter your username"
                      className={`text-general-foreground h-[48px] w-full rounded-[8px] border-[0.5px] border-[#E5E5E5] pl-10 text-[14px] focus-visible:ring-1 focus-visible:ring-[#172554] ${
                        field.state.meta.errors.length > 0 ? "border-red-500" : ""
                      }`}
                      style={{ backgroundColor: "transparent" }}
                    />
                  </div>
                  {field.state.meta.errors.length > 0 && (
                    <p className="text-[12px] text-red-500">{field.state.meta.errors.join(", ")}</p>
                  )}
                </div>
              )}
            </form.Field>

            {/* Password Field */}
            <form.Field
              name="password"
              validators={{
                onChange: ({ value }: { value: string }) => {
                  const result = loginSchema.shape.password.safeParse(value);
                  return result.success ? undefined : result.error.issues[0].message;
                },
              }}
            >
              {(field) => (
                <div className="space-y-1">
                  <Label
                    htmlFor={field.name}
                    className="text-general-foreground flex items-center gap-0.5 text-[14px] font-medium"
                  >
                    Password <span className="text-[#DC2626]">*</span>
                  </Label>
                  <div className="relative">
                    <div className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400">
                      <Lock size={20} strokeWidth={1.5} />
                    </div>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      className={`text-general-foreground h-[48px] w-full rounded-[8px] border-[0.5px] border-[#E5E5E5] px-10 text-[14px] focus-visible:ring-1 focus-visible:ring-[#172554] ${
                        field.state.meta.errors.length > 0 ? "border-red-500" : ""
                      }`}
                      style={{ backgroundColor: "transparent" }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-gray-400 transition-colors hover:text-gray-600"
                    >
                      {showPassword ? (
                        <Eye size={20} strokeWidth={1.5} />
                      ) : (
                        <EyeOff size={20} strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                  {field.state.meta.errors.length > 0 && (
                    <p className="text-[12px] text-red-500">{field.state.meta.errors.join(", ")}</p>
                  )}
                </div>
              )}
            </form.Field>

            {/* Login Error Message */}
            {loginError && (
              <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
                {loginError}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col space-y-4 pt-2">
              <Button
                type="submit"
                className="bg-general-primary text-general-primary-foreground hover:bg-general-primary-foreground h-[48px] w-full cursor-pointer rounded-[8px] font-medium transition-colors hover:text-black"
                isLoading={isLoading}
                disabled={isLoading}
              >
                Log in
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="text-general-primary h-[48px] w-full cursor-pointer rounded-[8px] font-medium hover:bg-blue-50 hover:text-[#1e3a8a]"
              >
                Forgot password?
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
