import { describe, expect, it } from "vitest";
import { initialProgram } from "../../src/domain/program";
import { getProgramDayChanges, mergeSelectedProgramChanges, parseCoachProgramProposal } from "../../src/domain/coach-program-proposal";

function validProposal() {
  const program = initialProgram.map((day) => ({
    ...day,
    mode: day.mode ?? "balanced" as const,
    templates: day.category === "strength"
      ? [{ id: "bench-press", name: "Développé couché", targetSets: 4, repRange: "4–6", restSeconds: 210 }]
      : []
  }));
  return {
    format: "forgetrack-program-proposal",
    schemaVersion: 1,
    rationale: "Augmenter légèrement le travail de force sur les mouvements principaux.",
    program
  };
}

describe("coach programme proposals", () => {
  it("accepts a well-formed proposal that preserves the seven programme days", () => {
    const parsed = parseCoachProgramProposal(validProposal(), initialProgram);
    expect(parsed.program).toHaveLength(7);
    expect(parsed.rationale).toContain("force");
  });

  it("rejects a proposal with missing or reordered programme days", () => {
    const proposal = validProposal();
    proposal.program.reverse();
    expect(() => parseCoachProgramProposal(proposal, initialProgram)).toThrow(/même ordre/);
  });

  it("preserves current optional fields when the proposal omits them", () => {
    const current = initialProgram.map((day) => ({ ...day, mode: "strength" as const, templates: day.category === "strength" ? [{ id: "bench-press", name: "Bench", targetSets: 3, repRange: "5–6", restSeconds: 180 }] : [] }));
    const proposal = validProposal();
    proposal.program[0].templates = undefined;
    proposal.program[0].mode = undefined;
    const parsed = parseCoachProgramProposal(proposal, current);
    expect(parsed.program[0].mode).toBe("strength");
    expect(parsed.program[0].templates?.[0].targetSets).toBe(3);
  });

  it("rejects unsafe exercise template values", () => {
    const proposal = validProposal();
    proposal.program[0].templates[0].targetSets = 99;
    expect(() => parseCoachProgramProposal(proposal, initialProgram)).toThrow(/valide/);
  });

  it("detects changed days and applies only selected changes", () => {
    const proposal = parseCoachProgramProposal(validProposal(), initialProgram);
    const changes = getProgramDayChanges(initialProgram, proposal.program);
    expect(changes).toHaveLength(3);

    const merged = mergeSelectedProgramChanges(initialProgram, changes, ["monday-push"]);
    expect(merged[0].templates?.[0].targetSets).toBe(4);
    expect(merged[2].templates).toBeUndefined();
    expect(merged[4].templates).toBeUndefined();
  });
});
