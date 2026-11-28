import { Suspense } from "react";
import LoginWrapper from "@/src/xpages/Login/wrapper";

export default function Login() {
  return (
    <>
      <a href="/harness" style={{ position: "fixed", right: 20, top: 16, zIndex: 50 }}>CoSQL 实验台</a>
    <Suspense fallback={null}>
      <LoginWrapper />
    </Suspense>
    </>
  );
}
