import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  Button,
  ContactForm,
  FAQAccordion,
  Hero,
  LinkButton,
  buttonVariantClasses,
} from "../src";

describe("Button", () => {
  it("renders children and defaults to the primary variant", () => {
    render(<Button>Click me</Button>);
    const button = screen.getByRole("button", { name: "Click me" });
    expect(button.className).toContain(buttonVariantClasses.primary);
  });

  it("applies the requested variant and merges custom classes", () => {
    render(
      <Button variant="secondary" className="custom-class">
        Go
      </Button>
    );
    const button = screen.getByRole("button", { name: "Go" });
    expect(button.className).toContain(buttonVariantClasses.secondary);
    expect(button.className).toContain("custom-class");
  });
});

describe("Button accent variant", () => {
  it("uses the accent tokens", () => {
    render(<Button variant="accent">Accent</Button>);
    expect(screen.getByRole("button", { name: "Accent" }).className).toContain(
      "bg-accent text-accent-foreground"
    );
  });
});

describe("LinkButton", () => {
  it("renders an anchor with the given href", () => {
    render(<LinkButton href="/contact">Contact us</LinkButton>);
    expect(screen.getByRole("link", { name: "Contact us" })).toHaveAttribute(
      "href",
      "/contact"
    );
  });
});

describe("Hero", () => {
  it("renders heading, eyebrow, body and both CTAs", () => {
    render(
      <Hero
        layout="centered"
        eyebrow="Eyebrow"
        heading="Big heading"
        body="Some body copy"
        primaryCta={{ label: "Primary", href: "/a" }}
        secondaryCta={{ label: "Secondary", href: "/b" }}
      />
    );
    expect(screen.getByRole("heading", { name: "Big heading" })).toBeInTheDocument();
    expect(screen.getByText("Eyebrow")).toBeInTheDocument();
    expect(screen.getByText("Some body copy")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Primary" })).toHaveAttribute("href", "/a");
    expect(screen.getByRole("link", { name: "Secondary" })).toHaveAttribute("href", "/b");
  });
});

describe("FAQAccordion", () => {
  const items = [
    { question: "Q one?", answer: "A one." },
    { question: "Q two?", answer: "A two." },
  ];

  it("opens the first item by default and toggles on click", () => {
    render(<FAQAccordion heading="FAQs" items={items} />);

    expect(screen.getByText("A one.")).toBeInTheDocument();
    expect(screen.queryByText("A two.")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Q two\?/ }));
    expect(screen.getByText("A two.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Q two\?/ }));
    expect(screen.queryByText("A two.")).not.toBeInTheDocument();
  });
});

describe("ContactForm", () => {
  it("submits field values and shows the success state", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const { container } = render(<ContactForm onSubmit={onSubmit} />);

    fireEvent.change(container.querySelector('[name="name"]')!, {
      target: { value: "Jamie" },
    });
    fireEvent.change(container.querySelector('[name="email"]')!, {
      target: { value: "jamie@example.com" },
    });
    fireEvent.change(container.querySelector('[name="message"]')!, {
      target: { value: "Hello there" },
    });
    fireEvent.submit(container.querySelector("form")!);

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Jamie",
      email: "jamie@example.com",
      message: "Hello there",
    });
    expect(await screen.findByText(/thanks|sent|success/i)).toBeInTheDocument();
  });

  it("shows the error state when submission rejects", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("boom"));
    const { container } = render(<ContactForm onSubmit={onSubmit} />);

    fireEvent.submit(container.querySelector("form")!);
    expect(await screen.findByText(/wrong|error|failed/i)).toBeInTheDocument();
  });
});
