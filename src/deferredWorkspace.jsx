import React, { Suspense, lazy } from 'react';

class WorkspaceLoadBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <div className="notice" role="alert">
      This workspace could not be loaded. Reloading may discard unsaved changes.
      <button className="button secondary" onClick={() => window.location.reload()}>Reload page</button>
    </div>;
    return this.props.children;
  }
}

// Keep optional workspace code out of the explorer's initial bundle.
export function deferredWorkspace(load, label) {
  const Workspace = lazy(load);
  return function DeferredWorkspace(props) {
    return <WorkspaceLoadBoundary>
      <Suspense fallback={<p className="fine" role="status">Loading {label}…</p>}>
        <Workspace {...props}/>
      </Suspense>
    </WorkspaceLoadBoundary>;
  };
}
