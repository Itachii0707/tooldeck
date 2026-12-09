import { useEffect, useState } from 'react';
import { filterTools } from '../lib/search';
import type { ToolDefinition } from '../types/tool';

interface SearchState {
  tools: ToolDefinition[];
  query: string;
  results: ToolDefinition[];
  error: unknown;
}

export function useToolSearch(tools: ToolDefinition[], query: string) {
  const normalizedQuery = query.trim();
  const [state, setState] = useState<SearchState>({
    tools: [],
    query: '',
    results: [],
    error: null,
  });

  useEffect(() => {
    let active = true;
    if (!normalizedQuery) {
      setState({ tools, query: '', results: tools, error: null });
      return () => {
        active = false;
      };
    }

    void filterTools(tools, normalizedQuery)
      .then((results) => {
        if (active) setState({ tools, query: normalizedQuery, results, error: null });
      })
      .catch((error: unknown) => {
        if (active) setState({ tools, query: normalizedQuery, results: [], error });
      });

    return () => {
      active = false;
    };
  }, [tools, normalizedQuery]);

  const isCurrent = state.tools === tools && state.query === normalizedQuery;
  return {
    results: normalizedQuery ? (isCurrent ? state.results : []) : tools,
    loading: Boolean(normalizedQuery) && !isCurrent,
    error: isCurrent ? state.error : null,
  };
}
