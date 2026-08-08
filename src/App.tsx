import { useEffect, useState } from "react";
import type { WorkoutCategory, WorkoutTemplate } from "./types";
import { getActiveSession, getTemplates } from "./storage";
import Home from "./components/Home";
import WorkoutBuilder from "./components/WorkoutBuilder";
import WorkoutSession from "./components/WorkoutSession";
import History from "./components/History";
import HistoryDetail from "./components/HistoryDetail";

type View =
  | { name: "home" }
  | { name: "builder"; templateId: string | null; initialCategory: WorkoutCategory }
  | { name: "session"; templateId: string }
  | { name: "history" }
  | { name: "historyDetail"; sessionId: string };

export default function App() {
  const [view, setView] = useState<View>({ name: "home" });
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);

  useEffect(() => {
    refreshTemplates();
    const draft = getActiveSession();
    if (draft && !draft.completedAt) {
      setView({ name: "session", templateId: draft.templateId });
    }
  }, []);

  function refreshTemplates() {
    setTemplates(getTemplates());
  }

  if (view.name === "home") {
    return (
      <Home
        templates={templates}
        onStart={(templateId) => setView({ name: "session", templateId })}
        onEdit={(templateId) => {
          const template = templates.find((t) => t.id === templateId);
          setView({ name: "builder", templateId, initialCategory: template?.category ?? "strength" });
        }}
        onNew={(category) => setView({ name: "builder", templateId: null, initialCategory: category })}
        onHistory={() => setView({ name: "history" })}
        onTemplatesChanged={refreshTemplates}
      />
    );
  }

  if (view.name === "builder") {
    return (
      <WorkoutBuilder
        templateId={view.templateId}
        initialCategory={view.initialCategory}
        onDone={() => {
          refreshTemplates();
          setView({ name: "home" });
        }}
        onCancel={() => setView({ name: "home" })}
      />
    );
  }

  if (view.name === "session") {
    const template = templates.find((t) => t.id === view.templateId);
    if (!template) {
      setView({ name: "home" });
      return null;
    }
    return <WorkoutSession template={template} onExit={() => setView({ name: "home" })} />;
  }

  if (view.name === "history") {
    return (
      <History
        onBack={() => setView({ name: "home" })}
        onOpen={(sessionId) => setView({ name: "historyDetail", sessionId })}
      />
    );
  }

  if (view.name === "historyDetail") {
    return (
      <HistoryDetail sessionId={view.sessionId} onBack={() => setView({ name: "history" })} />
    );
  }

  return null;
}
