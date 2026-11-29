import React, { useEffect, useMemo, useState } from "react";
import { MODULES } from "../data/questionBanks";
import { generateAssessment } from "../services/questionGenerator";
import { scoreAssessment } from "../services/scoringEngine";
import { clearDraft, loadDraft, saveDraft } from "../services/storage";
import type { Answers, AssessmentConfig, AssessmentReport, GeneratedAssessment, ModuleId } from "../types";
import "./assessment.css";

const ALL_MODULES = MODULES.map(m => m.id);

export function AssessmentPage() {
  const [config, setConfig] = useState<AssessmentConfig>({
    totalQuestions: 30, selectedModules: ALL_MODULES, strategy: "balanced",
  });
  const [assessment, setAssessment] = useState<GeneratedAssessment | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [report, setReport] = useState<AssessmentReport | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setAssessment(draft.assessment);
      setAnswers(draft.answers);
    }
  }, []);

  useEffect(() => {
    if (assessment && !report) saveDraft(assessment, answers);
  }, [assessment, answers, report]);

  const current = assessment?.questions[index];
  const answeredCount = assessment ? Object.keys(answers).length : 0;
  const progress = assessment ? Math.round(answeredCount / assessment.questions.length * 100) : 0;

  function start() {
    setError("");
    setReport(null);
    try {
      const next = generateAssessment(config);
      setAssessment(next);
      setAnswers({});
      setIndex(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "组卷失败，请检查配置。");
    }
  }

  function finish() {
    if (!assessment) return;
    if (answeredCount !== assessment.questions.length) {
      setError(`还有 ${assessment.questions.length - answeredCount} 道题未作答，请完成后提交。`);
      return;
    }
    setReport(scoreAssessment(assessment, answers));
    clearDraft();
    setError("");
  }

  function restart() {
    setAssessment(null); setAnswers({}); setIndex(0); setReport(null); clearDraft(); setError("");
  }

  if (report) return <main className="assessment-shell">
    <section className="assessment-card">
      <p className="assessment-eyebrow">PATHMAP · CAREER PROFILE</p>
      <h1>你的职业探索画像</h1>
      <p className="assessment-muted">已完成 {report.totalAnswered}/{report.totalQuestions} 道题</p>
      <div className="profile-summary">{report.profileSummary}</div>
      <h2>六维结果</h2>
      <div className="result-grid">
        {report.dimensions.map(d => <div className="result-item" key={`${d.module}-${d.dimension}`}>
          <div className="result-head"><strong>{d.moduleName}</strong><span>{d.dimension}</span></div>
          <div className="bar"><i style={{ width: `${d.score}%` }} /></div>
          <small>{d.score}/100 · {d.answered}题</small>
        </div>)}
      </div>
      <p className="assessment-muted">{report.disclaimer}</p>
      <button className="primary-btn" onClick={restart}>重新组卷</button>
    </section>
  </main>;

  if (!assessment) return <main className="assessment-shell">
    <section className="assessment-card">
      <p className="assessment-eyebrow">PATHMAP · ASSESSMENT CENTER</p>
      <h1>智能职业测评</h1>
      <p className="assessment-muted">选择题量与测评模块，系统将从题库中生成一份随机问卷。</p>
      <label className="field-label">本次题目数量：<b>{config.totalQuestions} 道</b></label>
      <input className="range" type="range" min="20" max="180" step="10" value={config.totalQuestions}
        onChange={e => setConfig({ ...config, totalQuestions: Number(e.target.value) })} />
      <div className="quick-counts">{[20,30,60,90,120,180].map(n =>
        <button key={n} className={config.totalQuestions===n?"chip active":"chip"} onClick={() => setConfig({ ...config, totalQuestions:n })}>{n}题</button>
      )}</div>
      <h2>选择测评模块</h2>
      <div className="module-list">{MODULES.map(m => <label className="module-option" key={m.id}>
        <input type="checkbox" checked={config.selectedModules.includes(m.id)}
          onChange={e => setConfig(c => ({ ...c, selectedModules: e.target.checked
            ? [...c.selectedModules, m.id] : c.selectedModules.filter(x => x !== m.id) }))} />
        <span><b>{m.name}</b><small>{m.description}</small></span>
      </label>)}</div>
      <h2>组卷方式</h2>
      <div className="strategy-list">
        <label><input type="radio" checked={config.strategy==="balanced"} onChange={() => setConfig({...config,strategy:"balanced"})}/> 均衡抽题（推荐）</label>
        <label><input type="radio" checked={config.strategy==="random"} onChange={() => setConfig({...config,strategy:"random"})}/> 完全随机</label>
      </div>
      {error && <p className="error-text">{error}</p>}
      <button className="primary-btn" onClick={start}>生成我的测评问卷</button>
      <p className="assessment-footnote">当前为演示题库。正式量表需遵守授权与专用评分规则。</p>
    </section>
  </main>;

  return <main className="assessment-shell">
    <section className="assessment-card">
      <div className="quiz-top"><span>职业测评</span><span>{index+1} / {assessment.questions.length}</span></div>
      <div className="progress-track"><i style={{width:`${progress}%`}} /></div>
      <p className="assessment-muted">已回答 {answeredCount} 道 · {current?.module}</p>
      <h1 className="question-title">{current?.prompt}</h1>
      <div className="answer-list">{current?.options.map(option => <button key={option.id}
        className={answers[current.id]===option.id?"answer-option selected":"answer-option"}
        onClick={() => setAnswers(a => ({...a,[current.id]:option.id}))}>{option.label}</button>)}</div>
      {error && <p className="error-text">{error}</p>}
      <div className="quiz-actions">
        <button className="secondary-btn" disabled={index===0} onClick={() => {setIndex(i=>i-1);setError("");}}>上一题</button>
        {index < assessment.questions.length-1
          ? <button className="primary-btn" disabled={!answers[current.id]} onClick={() => {setIndex(i=>i+1);setError("");}}>下一题</button>
          : <button className="primary-btn" onClick={finish}>提交并生成画像</button>}
      </div>
      <button className="text-btn" onClick={restart}>退出本次测评</button>
    </section>
  </main>;
}
