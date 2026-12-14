"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { QuizAnswer, QuizNode, QuizTree } from "@/data/types";
import { adminFetch } from "@/lib/admin-fetch";
import {
  computeMinDepths,
  listBranchGroups,
  newNodeId,
  nodeDisplayLabel,
  nodesInSubtree,
  type BranchNavGroup,
} from "@/lib/quiz-tree-helpers";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Validation = { ok: boolean; errors: string[]; warnings: string[] };
type ProgramOpt = { id: string; code: string; name: string };

const SHARED_LABEL = "Загальна частина";

function buildNodeBranchMap(
  tree: QuizTree,
  groups: BranchNavGroup[],
): Map<string, string> {
  const map = new Map<string, string>();
  for (const g of groups) {
    for (const id of nodesInSubtree(tree, g.rootNextId)) {
      map.set(id, g.label);
    }
  }
  // Корінь і розгалужувач — спільна частина
  if (groups[0]) {
    map.set(tree.startId, SHARED_LABEL);
    map.set(groups[0].forkNodeId, SHARED_LABEL);
  }
  return map;
}

export function QuizTreeEditor({ facultySlug }: { facultySlug: string }) {
  const [tree, setTree] = useState<QuizTree | null>(null);
  const [programs, setPrograms] = useState<ProgramOpt[]>([]);
  const [validation, setValidation] = useState<Validation | null>(null);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAllSteps, setShowAllSteps] = useState(false);
  const [focusNodeId, setFocusNodeId] = useState<string | null>(null);
  /** Тимчасова підсвітка карток гілки після jump */
  const [flashNodeIds, setFlashNodeIds] = useState<Set<string>>(new Set());
  const [stickyBranchLabel, setStickyBranchLabel] = useState(SHARED_LABEL);
  const [panelActiveKey, setPanelActiveKey] = useState<string | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch(
        `/api/admin/content/faculties/${facultySlug}/quiz`,
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Не вдалося завантажити");
        return;
      }
      setTree(data.tree);
      setPrograms(data.programs ?? []);
      setValidation(data.validation);
      setPublishedAt(data.publishedAt);
    } catch {
      setError("Мережева помилка");
    } finally {
      setLoading(false);
    }
  }, [facultySlug]);

  useEffect(() => {
    void load();
  }, [load]);

  const branchGroups = useMemo(
    () => (tree ? listBranchGroups(tree) : []),
    [tree],
  );

  const depths = useMemo(() => {
    if (!tree) return new Map<string, number>();
    return computeMinDepths(tree);
  }, [tree]);

  const nodeBranchMap = useMemo(() => {
    if (!tree) return new Map<string, string>();
    return buildNodeBranchMap(tree, branchGroups);
  }, [tree, branchGroups]);

  const orderedNodeIds = useMemo(() => {
    if (!tree) return [] as string[];
    return Object.keys(tree.nodes)
      .filter((id) => tree.nodes[id])
      .sort((a, b) => (depths.get(a) ?? 0) - (depths.get(b) ?? 0));
  }, [tree, depths]);

  const jumpToBranch = useCallback(
    (group: BranchNavGroup | null) => {
      if (!tree) return;
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);

      if (!group) {
        setPanelActiveKey(null);
        setFlashNodeIds(new Set());
        const firstId = orderedNodeIds[0] ?? tree.startId;
        document
          .getElementById(`node-${firstId}`)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
        setStickyBranchLabel(SHARED_LABEL);
        return;
      }

      const key = `${group.forkNodeId}:${group.answerIndex}`;
      setPanelActiveKey(key);
      const ids = nodesInSubtree(tree, group.rootNextId);
      setFlashNodeIds(ids);
      flashTimerRef.current = setTimeout(() => {
        setFlashNodeIds(new Set());
      }, 1600);

      const firstInBranch = orderedNodeIds.find((id) => ids.has(id));
      const targetId = firstInBranch ?? group.rootNextId;
      document
        .getElementById(`node-${targetId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      setStickyBranchLabel(group.label);
    },
    [tree, orderedNodeIds],
  );

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  // Sticky підпис гілки за скролом карток
  useEffect(() => {
    if (!tree || orderedNodeIds.length === 0) return;

    const ratios = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.getAttribute("data-node-id");
          if (!id) continue;
          ratios.set(id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        // Найближча до верху картка з ненульовим ratio серед верхньої третини
        let bestId: string | null = null;
        let bestScore = -1;
        for (const id of orderedNodeIds) {
          const ratio = ratios.get(id) ?? 0;
          if (ratio <= 0) continue;
          const el = document.getElementById(`node-${id}`);
          if (!el) continue;
          const top = el.getBoundingClientRect().top;
          // Пріоритет карткам ближче до «якоря» sticky (~120px від верху)
          const score = ratio * 10 - Math.abs(top - 120) / 100;
          if (score > bestScore) {
            bestScore = score;
            bestId = id;
          }
        }
        if (bestId) {
          setStickyBranchLabel(nodeBranchMap.get(bestId) ?? SHARED_LABEL);
        }
      },
      {
        root: null,
        rootMargin: "-80px 0px -55% 0px",
        threshold: [0, 0.15, 0.35, 0.6, 1],
      },
    );

    for (const id of orderedNodeIds) {
      const el = document.getElementById(`node-${id}`);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [tree, orderedNodeIds, nodeBranchMap]);

  function updateTree(next: QuizTree) {
    setTree(next);
  }

  function updateNode(id: string, node: QuizNode) {
    setTree((prev) =>
      prev ? { ...prev, nodes: { ...prev.nodes, [id]: node } } : prev,
    );
  }

  /** Нова відповідь → нове порожнє питання (картка з'явиться в списку). */
  function addAnswerLeadingToNewQuestion(nodeId: string) {
    if (!tree) return;
    const node = tree.nodes[nodeId];
    if (!node || node.type !== "question") return;

    const qId = newNodeId();
    const rId = newNodeId();
    const nodes: Record<string, QuizNode> = {
      ...tree.nodes,
      [rId]: {
        type: "result",
        id: rId,
        programIds: [programs[0]?.id ?? ""],
        explanation: "",
      },
      [qId]: {
        type: "question",
        id: qId,
        text: "",
        answers: [
          { text: "", nextId: rId },
          { text: "", nextId: rId },
        ],
      },
    };

    const answers = [...node.answers, { text: "", nextId: qId }];
    const uniqueNext = new Set(answers.map((a) => a.nextId));
    if (uniqueNext.size >= 2 && answers.some((a) => !a.branchLabel)) {
      const labeled = answers.map((a, i) => {
        if (a.branchLabel) return a;
        const name = window.prompt(
          `Назва гілки для відповіді ${i + 1}${a.text ? ` («${a.text}»)` : ""}:`,
          a.text.trim() || `Гілка ${i + 1}`,
        );
        return {
          ...a,
          branchLabel: name?.trim() || `Гілка ${i + 1}`,
        };
      });
      updateTree({
        ...tree,
        nodes: { ...nodes, [nodeId]: { ...node, answers: labeled } },
      });
      setFocusNodeId(qId);
      return;
    }

    updateTree({
      ...tree,
      nodes: { ...nodes, [nodeId]: { ...node, answers } },
    });
    setFocusNodeId(qId);
  }

  function retargetAnswerToNewQuestion(nodeId: string, answerIndex: number) {
    if (!tree) return;
    const node = tree.nodes[nodeId];
    if (!node || node.type !== "question") return;

    const qId = newNodeId();
    const rId = newNodeId();
    const answers = node.answers.slice();
    answers[answerIndex] = { ...answers[answerIndex], nextId: qId };

    updateTree({
      ...tree,
      nodes: {
        ...tree.nodes,
        [rId]: {
          type: "result",
          id: rId,
          programIds: [programs[0]?.id ?? ""],
          explanation: "",
        },
        [qId]: {
          type: "question",
          id: qId,
          text: "",
          answers: [
            { text: "", nextId: rId },
            { text: "", nextId: rId },
          ],
        },
        [nodeId]: { ...node, answers },
      },
    });
    setFocusNodeId(qId);
  }

  function retargetAnswerToNewResult(nodeId: string, answerIndex: number) {
    if (!tree) return;
    const node = tree.nodes[nodeId];
    if (!node || node.type !== "question") return;
    const rId = newNodeId();
    const answers = node.answers.slice();
    answers[answerIndex] = { ...answers[answerIndex], nextId: rId };
    updateTree({
      ...tree,
      nodes: {
        ...tree.nodes,
        [rId]: {
          type: "result",
          id: rId,
          programIds: [programs[0]?.id ?? ""],
          explanation: "",
        },
        [nodeId]: { ...node, answers },
      },
    });
    setFocusNodeId(rId);
  }

  function deleteNode(id: string) {
    if (!tree || id === tree.startId) return;
    const nodes = { ...tree.nodes };
    delete nodes[id];
    updateTree({ ...tree, nodes });
  }

  async function saveDraft() {
    if (!tree) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await adminFetch(
        `/api/admin/content/faculties/${facultySlug}/quiz`,
        { method: "PUT", body: JSON.stringify(tree) },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Помилка збереження");
        return;
      }
      setValidation(data.validation);
      setMessage("Чернетку збережено");
    } catch {
      setError("Мережева помилка");
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (tree) {
        const saveRes = await adminFetch(
          `/api/admin/content/faculties/${facultySlug}/quiz`,
          { method: "PUT", body: JSON.stringify(tree) },
        );
        const saveData = await saveRes.json();
        if (!saveRes.ok) {
          setError(saveData.error ?? "Помилка збереження");
          setBusy(false);
          return;
        }
        setValidation(saveData.validation);
      }
      const res = await adminFetch(
        `/api/admin/content/faculties/${facultySlug}/quiz/publish`,
        { method: "POST", body: "{}" },
      );
      const data = await res.json();
      if (!res.ok) {
        setValidation(data.validation ?? null);
        setError(data.error ?? "Публікація невдала");
        return;
      }
      setValidation(data.validation);
      setMessage("Опубліковано. Сайт оновлено.");
      await load();
    } catch {
      setError("Мережева помилка");
    } finally {
      setBusy(false);
    }
  }

  async function rollback() {
    if (
      !window.confirm(
        "Повернути попередню опубліковану версію (і зробити її знову published)?",
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await adminFetch(
        `/api/admin/content/faculties/${facultySlug}/quiz/rollback`,
        { method: "POST", body: JSON.stringify({ restorePublished: true }) },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Відкат невдалий");
        return;
      }
      setMessage("Відновлено попередню опубліковану версію");
      await load();
    } catch {
      setError("Мережева помилка");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Завантаження дерева…
      </p>
    );
  }

  if (!tree) {
    return (
      <p className="text-sm text-destructive">
        {error ?? "Немає даних. Запустіть seed:content."}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={() => void saveDraft()}
          disabled={busy}
          className="min-h-10"
        >
          Зберегти чернетку
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => void publish()}
          disabled={busy}
          className="min-h-10"
        >
          Опублікувати
        </Button>
        <Link
          href={`/admin/content/${facultySlug}/quiz/preview`}
          className={cn(buttonVariants({ variant: "outline" }), "min-h-10")}
        >
          Preview тесту
        </Link>
        <Button
          type="button"
          variant="outline"
          onClick={() => void rollback()}
          disabled={busy}
          className="min-h-10"
        >
          Повернутись до попередньої published
        </Button>
      </div>

      {publishedAt && (
        <p className="text-xs text-muted-foreground">
          Поточна публікація: {new Date(publishedAt).toLocaleString("uk-UA")}
        </p>
      )}

      {branchGroups.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Гілки</CardTitle>
            <CardDescription>
              Клік по гілці прокручує до її карток і коротко підсвічує їх. Список
              карток завжди повний.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1">
            <button
              type="button"
              onClick={() => jumpToBranch(null)}
              className={cn(
                "block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors",
                panelActiveKey === null
                  ? "bg-primary/10 font-medium"
                  : "hover:bg-muted",
              )}
            >
              Усі гілки
            </button>
            {branchGroups.map((g) => {
              const key = `${g.forkNodeId}:${g.answerIndex}`;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => jumpToBranch(g)}
                  className={cn(
                    "block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors",
                    panelActiveKey === key
                      ? "bg-primary/10 font-medium"
                      : "hover:bg-muted",
                  )}
                >
                  {g.label}
                </button>
              );
            })}
          </CardContent>
        </Card>
      )}

      <div className="space-y-1.5">
        <Label>Стартове питання</Label>
        <select
          value={tree.startId}
          onChange={(e) => setTree({ ...tree, startId: e.target.value })}
          className="flex h-10 w-full max-w-xl rounded-lg border border-input bg-transparent px-2.5 text-sm"
        >
          {Object.values(tree.nodes)
            .filter((n) => n.type === "question")
            .map((n) => (
              <option key={n.id} value={n.id}>
                {nodeDisplayLabel(n)}
              </option>
            ))}
        </select>
      </div>

      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <input
          type="checkbox"
          checked={showAllSteps}
          onChange={(e) => setShowAllSteps(e.target.checked)}
        />
        При виборі «з наявних» показувати всі кроки (не лише наступний)
      </label>

      {validation && (
        <Card
          className={
            validation.ok ? "border-primary/30" : "border-destructive/40"
          }
        >
          <CardHeader>
            <CardTitle className="text-base">
              Валідація {validation.ok ? "✔" : "✖"}
            </CardTitle>
            <CardDescription>
              Перед публікацією всі помилки мають бути виправлені.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {validation.errors.map((e) => (
              <p key={e} className="text-destructive">
                ✖ {e}
              </p>
            ))}
            {validation.warnings.map((w) => (
              <p key={w} className="text-muted-foreground">
                ⚠ {w}
              </p>
            ))}
            {validation.ok && validation.warnings.length === 0 && (
              <p className="text-primary">Помилок немає</p>
            )}
          </CardContent>
        </Card>
      )}

      {error && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">
          {message}
        </p>
      )}

      <div className="space-y-4">
        {branchGroups.length > 0 && (
          <div className="sticky top-0 z-20 -mx-1 border-b border-border/60 bg-background/95 px-1 py-2.5 backdrop-blur supports-[backdrop-filter]:bg-background/80">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Поточна гілка
            </p>
            <p className="text-sm font-semibold text-foreground">
              {stickyBranchLabel}
            </p>
          </div>
        )}
        {orderedNodeIds.map((id) => {
          const node = tree.nodes[id];
          if (!node) return null;
          const step = depths.get(id);
          const highlighted = flashNodeIds.has(id);
          if (node.type === "question") {
            return (
              <QuestionCard
                key={node.id}
                node={node}
                step={step}
                focused={focusNodeId === node.id}
                highlighted={highlighted}
                isStart={node.id === tree.startId}
                tree={tree}
                depths={depths}
                showAllSteps={showAllSteps}
                onChange={(n) => updateNode(node.id, n)}
                onDelete={() => deleteNode(node.id)}
                onAddAnswer={() => addAnswerLeadingToNewQuestion(node.id)}
                onNewQuestion={(i) => retargetAnswerToNewQuestion(node.id, i)}
                onNewResult={(i) => retargetAnswerToNewResult(node.id, i)}
                onPickExisting={(i, nextId) => {
                  const answers = node.answers.slice();
                  answers[i] = { ...answers[i], nextId };
                  updateNode(node.id, { ...node, answers });
                }}
              />
            );
          }
          return (
            <ResultCard
              key={node.id}
              node={node}
              step={step}
              focused={focusNodeId === node.id}
              highlighted={highlighted}
              programs={programs}
              onChange={(n) => updateNode(node.id, n)}
              onDelete={() => deleteNode(node.id)}
            />
          );
        })}
      </div>
    </div>
  );
}

function QuestionCard({
  node,
  step,
  focused,
  highlighted,
  isStart,
  tree,
  depths,
  showAllSteps,
  onChange,
  onDelete,
  onAddAnswer,
  onNewQuestion,
  onNewResult,
  onPickExisting,
}: {
  node: Extract<QuizNode, { type: "question" }>;
  step: number | undefined;
  focused: boolean;
  highlighted: boolean;
  isStart: boolean;
  tree: QuizTree;
  depths: Map<string, number>;
  showAllSteps: boolean;
  onChange: (n: QuizNode) => void;
  onDelete: () => void;
  onAddAnswer: () => void;
  onNewQuestion: (answerIndex: number) => void;
  onNewResult: (answerIndex: number) => void;
  onPickExisting: (answerIndex: number, nextId: string) => void;
}) {
  return (
    <Card
      className={cn(
        "scroll-mt-16 transition-[box-shadow,background-color] duration-300",
        focused && "ring-2 ring-primary/40",
        highlighted && "bg-primary/5 ring-2 ring-primary/50",
      )}
      id={`node-${node.id}`}
      data-node-id={node.id}
    >
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Питання
            {step !== undefined ? ` · крок ${step + 1}` : ""}
            {isStart ? " · старт" : ""}
          </p>
          <CardTitle className="mt-1 text-lg">
            {node.text.trim() || "Нове питання"}
          </CardTitle>
        </div>
        {!isStart && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onDelete}
            aria-label="Видалити"
          >
            <Trash2 className="size-4 text-destructive" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label>Текст питання</Label>
          <textarea
            value={node.text}
            onChange={(e) => onChange({ ...node, text: e.target.value })}
            rows={2}
            placeholder="Введіть текст питання…"
            className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm"
          />
        </div>
        <div className="space-y-3">
          <Label>Варіанти відповідей</Label>
          {node.answers.map((answer, index) => (
            <AnswerEditor
              key={`${node.id}-${index}`}
              answer={answer}
              currentDepth={step ?? 0}
              tree={tree}
              depths={depths}
              showAllSteps={showAllSteps}
              excludeId={node.id}
              onTextChange={(text) => {
                const answers = node.answers.slice();
                answers[index] = { ...answer, text };
                onChange({ ...node, answers });
              }}
              onBranchLabelChange={(branchLabel) => {
                const answers = node.answers.slice();
                answers[index] = {
                  ...answer,
                  branchLabel: branchLabel || undefined,
                };
                onChange({ ...node, answers });
              }}
              onNewQuestion={() => onNewQuestion(index)}
              onNewResult={() => onNewResult(index)}
              onPickExisting={(nextId) => onPickExisting(index, nextId)}
            />
          ))}
          <Button
            type="button"
            variant="outline"
            className="min-h-9"
            onClick={onAddAnswer}
          >
            <Plus className="size-4" /> Відповідь (нове питання)
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function AnswerEditor({
  answer,
  currentDepth,
  tree,
  depths,
  showAllSteps,
  excludeId,
  onTextChange,
  onBranchLabelChange,
  onNewQuestion,
  onNewResult,
  onPickExisting,
}: {
  answer: QuizAnswer;
  currentDepth: number;
  tree: QuizTree;
  depths: Map<string, number>;
  showAllSteps: boolean;
  excludeId: string;
  onTextChange: (text: string) => void;
  onBranchLabelChange: (label: string) => void;
  onNewQuestion: () => void;
  onNewResult: () => void;
  onPickExisting: (nextId: string) => void;
}) {
  const [pickOpen, setPickOpen] = useState(false);
  const next = tree.nodes[answer.nextId];
  const expectedDepth = currentDepth + 1;

  const existingQuestions = Object.values(tree.nodes).filter((n) => {
    if (n.type !== "question" || n.id === excludeId) return false;
    if (showAllSteps) return true;
    return depths.get(n.id) === expectedDepth;
  });

  const existingResults = Object.values(tree.nodes).filter(
    (n) => n.type === "result",
  );

  return (
    <div className="space-y-2 rounded-xl border border-border p-3">
      <Input
        value={answer.text}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder="Текст відповіді"
        className="min-h-10"
      />
      {answer.branchLabel != null && (
        <div className="space-y-1">
          <Label className="text-xs">Назва гілки</Label>
          <Input
            value={answer.branchLabel}
            onChange={(e) => onBranchLabelChange(e.target.value)}
            className="min-h-9"
          />
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Далі:{" "}
        <span className="text-foreground">
          {next
            ? `${next.type === "question" ? "питання" : "результат"} — ${nodeDisplayLabel(next)}`
            : "вузол відсутній"}
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          className="min-h-9"
          onClick={onNewQuestion}
        >
          → нове питання
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-9"
          onClick={onNewResult}
        >
          → новий результат
        </Button>
        <button
          type="button"
          className="text-sm text-primary underline-offset-2 hover:underline"
          onClick={() => setPickOpen((v) => !v)}
        >
          {pickOpen ? "Сховати наявні" : "або обрати з наявних"}
        </button>
      </div>
      {pickOpen && (
        <div className="space-y-2 rounded-lg bg-muted/40 p-3">
          <p className="text-xs text-muted-foreground">
            {showAllSteps
              ? "Усі питання цього факультету"
              : `Питання кроку ${expectedDepth + 1} (глибина ${expectedDepth})`}
          </p>
          <select
            value={next?.type === "question" ? answer.nextId : ""}
            onChange={(e) => {
              if (e.target.value) onPickExisting(e.target.value);
            }}
            className="flex h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
          >
            <option value="">— питання —</option>
            {existingQuestions.map((n) => (
              <option key={n.id} value={n.id}>
                {nodeDisplayLabel(n)}
              </option>
            ))}
          </select>
          <select
            value={next?.type === "result" ? answer.nextId : ""}
            onChange={(e) => {
              if (e.target.value) onPickExisting(e.target.value);
            }}
            className="flex h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
          >
            <option value="">— результат —</option>
            {existingResults.map((n) => (
              <option key={n.id} value={n.id}>
                {nodeDisplayLabel(n)}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}

function ResultCard({
  node,
  step,
  focused,
  highlighted,
  programs,
  onChange,
  onDelete,
}: {
  node: Extract<QuizNode, { type: "result" }>;
  step: number | undefined;
  focused: boolean;
  highlighted: boolean;
  programs: ProgramOpt[];
  onChange: (n: QuizNode) => void;
  onDelete: () => void;
}) {
  const p0 = node.programIds[0] ?? "";
  const p1 = node.programIds[1] ?? "";

  return (
    <Card
      className={cn(
        "scroll-mt-16 border-primary/20 transition-[box-shadow,background-color] duration-300",
        focused && "ring-2 ring-primary/40",
        highlighted && "bg-primary/5 ring-2 ring-primary/50",
      )}
      id={`node-${node.id}`}
      data-node-id={node.id}
    >
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Результат
            {step !== undefined ? ` · крок ${step + 1}` : ""}
          </p>
          <CardTitle className="mt-1 text-lg">
            {node.explanation.trim() || "Новий результат"}
          </CardTitle>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label="Видалити"
        >
          <Trash2 className="size-4 text-destructive" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Програма 1</Label>
            <select
              value={p0}
              onChange={(e) => {
                const next = e.target.value;
                onChange({
                  ...node,
                  programIds: p1 ? [next, p1] : [next],
                });
              }}
              className="flex h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
            >
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Програма 2 (опційно)</Label>
            <select
              value={p1}
              onChange={(e) => {
                const next = e.target.value;
                onChange({
                  ...node,
                  programIds: next ? [p0, next] : [p0],
                });
              }}
              className="flex h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
            >
              <option value="">— немає —</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Пояснення</Label>
          <textarea
            value={node.explanation}
            onChange={(e) =>
              onChange({ ...node, explanation: e.target.value })
            }
            rows={3}
            className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm"
          />
        </div>
      </CardContent>
    </Card>
  );
}
