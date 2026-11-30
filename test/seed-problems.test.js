// 시드된 문제 자체를 검증한다: 해설 코드는 모든 케이스를 통과하고, 시작 코드는 그대로 제출해도 정답이 아니어야 한다.
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { models, resetDatabase, sequelize } from "./helpers.js";
import { judge, RESULTS } from "../src/services/judge.service.js";

const { Problem, ProblemCase } = models;

const solutionCode = (html) =>
  html
    .match(/<pre>([\s\S]*?)<\/pre>/)[1]
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");

describe("시드 문제", () => {
  let problems;
  let cases;

  before(async () => {
    await resetDatabase();
    problems = await Problem.findAll({ order: [["id", "ASC"]], raw: true });
    cases = await ProblemCase.findAll({ order: [["ord", "ASC"]], raw: true });
  });

  after(() => sequelize.close());

  const casesOf = (p) => cases.filter((c) => c.problemId === p.id);

  it("모든 문제에 공개 샘플 케이스가 있다", () => {
    for (const p of problems) assert.ok(casesOf(p).some((c) => c.isSample), `${p.id}. ${p.title}`);
  });

  it("해설 코드는 모든 케이스(숨김 포함)를 통과한다", async () => {
    for (const p of problems) {
      const verdict = await judge(solutionCode(p.solutionHtml), casesOf(p));
      assert.equal(verdict.result, RESULTS.ACCEPTED, `${p.id}. ${p.title}: ${JSON.stringify(verdict)}`);
    }
  });

  it("시작 코드를 그대로 제출하면 정답이 아니다", async () => {
    for (const p of problems) {
      const verdict = await judge(p.starterCode, casesOf(p));
      assert.equal(verdict.result, RESULTS.WRONG_ANSWER, `${p.id}. ${p.title}: ${JSON.stringify(verdict)}`);
    }
  });
});
