import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassTaskCard } from "@/components/glass/GlassTaskCard";

describe("Liquid Glass UI Components", () => {
  it("renders GlassButton and handles click events", () => {
    const onClick = vi.fn();
    render(<GlassButton onClick={onClick}>Launch Project</GlassButton>);
    const btn = screen.getByRole("button", { name: "Launch Project" });
    expect(btn).toBeInTheDocument();
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("disables GlassButton when loading", () => {
    render(<GlassButton loading>Saving</GlassButton>);
    expect(screen.getByRole("button", { name: "Saving" })).toBeDisabled();
  });

  it("renders GlassTaskCard with priority, labels, and checklist counts", () => {
    const onClick = vi.fn();
    render(
      <GlassTaskCard
        onClick={onClick}
        task={{
          id: "t_1",
          title: "Verify Glass Kanban Dragging",
          priority: "URGENT",
          status: "In Progress",
          labels: [{ label: { id: "l1", name: "UI", color: "#6366f1" } }],
          checklists: [{ items: [{ isCompleted: true }, { isCompleted: false }] }],
          _count: { comments: 3, attachments: 1 },
          assignees: [{ user: { id: "u1", name: "Alex Rivera" } }],
        }}
      />
    );

    expect(screen.getByText("Verify Glass Kanban Dragging")).toBeInTheDocument();
    expect(screen.getByText("Urgent")).toBeInTheDocument();
    expect(screen.getByText("UI")).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
