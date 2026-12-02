import { describe, expect, it } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import App from "../App.tsx";

describe("App", () => {
  it("affiche le titre du jeu", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Cendres et Vapeur" }),
    ).toBeInTheDocument();
  });
});
