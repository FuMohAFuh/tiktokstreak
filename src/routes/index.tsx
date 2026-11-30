import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from '@/components/streakly/workspace';
import { pageHead } from '@/lib/streakly/metadata';

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head:()=>pageHead('Overview — نظرة عامة'),
  component: Index,
});

// IMPORTANT: Replace this placeholder. See ./README.md for routing conventions.
function Index() {
  return <Workspace section="dashboard" isDemo />;
}