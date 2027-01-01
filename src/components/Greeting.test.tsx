// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Greeting } from "./Greeting";

afterEach(cleanup);

describe("Greeting", () => {
  it("あいさつ、サービス名、バージョンを表示する", () => {
    render(<Greeting service="loan-portal-service" version="sha-1234567" />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Hello, World");
    expect(screen.getByText("loan-portal-service")).toBeDefined();
    expect(screen.getByText("バージョン: sha-1234567")).toBeDefined();
  });
});
