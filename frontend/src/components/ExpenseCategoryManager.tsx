import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import {
  createExpenseCategory,
  deleteExpenseCategory,
  fetchExpenseCategories,
  updateExpenseCategory,
  type ApiExpenseCategory,
} from "@/lib/api";
import { cachedQueryOptions, queryKeys } from "@/lib/query-cache";
import { createTemporaryId } from "@/lib/utils";

export function ExpenseCategoryManager() {
  const queryClient = useQueryClient();
  const categoriesQuery = useQuery(
    cachedQueryOptions("statuses", {
      queryKey: queryKeys.statuses("expense-categories"),
      queryFn: fetchExpenseCategories,
    }),
  );
  const [mounted, setMounted] = useState(false);
  const categories = mounted
    ? (categoriesQuery.data || []) as ApiExpenseCategory[]
    : [];
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  useEffect(() => setMounted(true), []);
  const categoryKey = queryKeys.statuses("expense-categories");
  const updateCache = (
    updater: (current: ApiExpenseCategory[]) => ApiExpenseCategory[],
  ) => {
    queryClient.setQueryData<ApiExpenseCategory[]>(categoryKey, (current = []) =>
      updater(current),
    );
  };
  const restore = (previous: ApiExpenseCategory[] | undefined) => {
    queryClient.setQueryData(categoryKey, previous);
  };
  const add = () => {
    const categoryName = name.trim();
    if (!categoryName) return;
    const previous = queryClient.getQueryData<ApiExpenseCategory[]>(categoryKey);
    const temporaryCategory: ApiExpenseCategory = {
      id: createTemporaryId(),
      name: categoryName,
      sortOrder: Math.max(0, ...categories.map((category) => category.sortOrder)) + 1,
    };
    updateCache((current) => [...current, temporaryCategory]);
    setName("");
    void createExpenseCategory({ name: categoryName }).then(
      (createdCategory) => updateCache((current) => current.map((category) => category.id === temporaryCategory.id ? createdCategory : category)),
      () => restore(previous),
    );
  };
  const move = (category: ApiExpenseCategory, direction: -1 | 1) => {
    const target = categories[categories.indexOf(category) + direction];
    if (!target) return;
    const previous = queryClient.getQueryData<ApiExpenseCategory[]>(categoryKey);
    updateCache((current) => current.map((item) => {
      if (item.id === category.id) return { ...item, sortOrder: target.sortOrder };
      if (item.id === target.id) return { ...item, sortOrder: category.sortOrder };
      return item;
    }).sort((a, b) => a.sortOrder - b.sortOrder));
    void Promise.all([
      updateExpenseCategory(category.id, { sortOrder: target.sortOrder }),
      updateExpenseCategory(target.id, { sortOrder: category.sortOrder }),
    ]).catch(() => restore(previous));
  };
  const rename = (category: ApiExpenseCategory) => {
    if (!draft.trim() || draft.trim() === category.name) return;
    const categoryName = draft.trim();
    const previous = queryClient.getQueryData<ApiExpenseCategory[]>(categoryKey);
    updateCache((current) => current.map((item) => item.id === category.id ? { ...item, name: categoryName } : item));
    void updateExpenseCategory(category.id, { name: categoryName }).catch(() => restore(previous));
  };
  const remove = (category: ApiExpenseCategory) => {
    const previous = queryClient.getQueryData<ApiExpenseCategory[]>(categoryKey);
    updateCache((current) => current.filter((item) => item.id !== category.id));
    void deleteExpenseCategory(category.id).catch(() => restore(previous));
  };

  return (
    <section
      data-testid="expense-categories-manager"
      className="rounded-3xl bg-card p-6 craft-shadow"
    >
      <h2 className="font-display text-base font-bold tracking-wide">
        Expense categories
      </h2>

      <p className="mt-1 text-sm text-muted-foreground">
        Create and order the categories used by your expenses.
      </p>

      <div className="mt-4 flex gap-2">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && add()}
          placeholder="New category"
          className="min-w-0 flex-1 rounded-xl bg-secondary px-3 py-2 text-sm outline-none"
        />

        <button
          type="button"
          onClick={add}
          className="rounded-xl bg-primary px-3 text-primary-foreground"
          aria-label="Add expense category"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <ul className="mt-4 space-y-2">
        {categories.map((category, index) => (
          <li
            key={category.id}
            className="flex items-center gap-2 rounded-xl bg-secondary/60 px-3 py-2"
          >
            {editing === category.id ? (
              <input
                autoFocus
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={() => {
                  void rename(category);
                  setEditing(null);
                }}
                onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            ) : (
              <span className="min-w-0 flex-1 text-sm font-semibold">
                {formatCategory(category.name)}
              </span>
            )}

            <button
              type="button"
              disabled={index === 0}
              onClick={() => move(category, -1)}
              aria-label={`Move ${category.name} up`}
            >
              <ArrowUp className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={index === categories.length - 1}
              onClick={() => move(category, 1)}
              aria-label={`Move ${category.name} down`}
            >
              <ArrowDown className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setEditing(category.id);
                setDraft(category.name);
              }}
              aria-label={`Rename ${category.name}`}
            >
              <Pencil className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => remove(category)}
              aria-label={`Delete ${category.name}`}
            >
              <Trash2 className="h-4 w-4 text-rose-700" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function formatCategory(category: string) {
  return category.replace(/\b\w/g, (letter) => letter.toUpperCase());
}
