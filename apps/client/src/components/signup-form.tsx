import { cn } from "../lib/utils"
import { Button } from "./ui/button"
import { Card, CardContent } from "./ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "./ui/field"
import { Input } from "./ui/input"
import sideImage from "../assets/sign.png"
import { useNavigate } from "react-router-dom"
import { useState } from "react"
import axios from "axios"
import { BACKEND_URL } from "../lib/config"
import { toast } from "sonner"

export function SignupForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent){
    e.preventDefault();
    setLoading(true);

    const form = e.target as HTMLFormElement;
    const username = (form.elements.namedItem("name") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;

    try{
      await axios.post(`${BACKEND_URL}/api/auth/signup`, {
        username,
        email,
        password,
      }, { withCredentials: true });

      window.location.assign("/dashboard");
    }catch(err) {
      toast.error(axios.isAxiosError(err) ? err.response?.data?.message ?? "Signup failed" : "Signup failed");
    } finally {
      setLoading(false)
    }

  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0">
        <CardContent className="grid p-0 md:grid-cols-2">
          <form className="p-6 md:p-8" onSubmit={handleSignup}>
            <FieldGroup className="font-vietnam">
              <div className="flex flex-col items-center gap-2 text-center">
                <h1 className="text-2xl  font-bold">Create your account</h1>
                <p className="text-muted-foreground text-sm text-balance">
                  Enter your details to create your account
                </p>
              </div>
            <Field>
              <FieldLabel htmlFor="name">Username</FieldLabel>
              <Input id="name" name="name" type="text" placeholder="Harkirat" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="example@mail.com"
                  required
                />
                <FieldDescription>
                  We&apos;ll use this to contact you. We will not share your
                  email with anyone else.
                </FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input id="password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
              </Field>
              <Field>
                <Button type="submit" disabled={loading} className="bg-corporateBlue hover:bg-corporateBlue/90 ">Create Account</Button>
              </Field>
              <FieldDescription className="text-center">
                Already have an account? <a href="#"
                onClick={(e) => {
                  e.preventDefault(); 
                  navigate("/signin")
                }}>Sign in</a>
              </FieldDescription>
            </FieldGroup>
          </form>
          <div className="bg-muted relative hidden md:block">
            <img
              src={sideImage}
              alt="Image"
              className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
            />
          </div>
        </CardContent>
      </Card>
      <FieldDescription className="px-6 text-center font-vietnam font-thin">
        By clicking continue, you agree to our <a href="#">Terms of Service</a>{" "}
        and <a href="#">Privacy Policy</a>.
      </FieldDescription>
    </div>
  )
}
