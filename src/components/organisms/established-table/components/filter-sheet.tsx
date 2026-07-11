import * as Components from "@/components";
import { X, ChevronDown, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { IFilterSheetProps } from "../types";

export function FilterSheet({
  handleApply,
  handleOpenChange,
  handleReset,
  filterKeys,
  draft,
  toggleValue,
  open,
  filterOptions,
}: IFilterSheetProps) {
  return (
    <Components.Sheet open={open} onOpenChange={handleOpenChange}>
      <Components.SheetContent
        side="right"
        className="m-5 flex h-[calc(100vh-2.5rem)] flex-col rounded-lg p-0 sm:max-w-md"
        showCloseButton
      >
        {/* ── Header ─────────────────────────────────── */}
        <Components.SheetHeader className="px-4 pt-4 pb-0">
          <Components.SheetTitle className="text-base font-semibold">Filters</Components.SheetTitle>
          <Components.SheetDescription>
            Filter the data based on your preferences
          </Components.SheetDescription>
        </Components.SheetHeader>

        {/* ── Body ───────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <div className="flex flex-col gap-4">
            {filterKeys?.map((key, idx) => {
              const group = filterOptions[key];
              const variant = group?.variant ?? "checkbox";
              const selectedValue = draft[key]?.[0];

              return (
                <div key={key}>
                  {/* Separator between groups */}
                  {idx > 0 && <Components.Separator className="mb-4" />}

                  {/* Group label */}
                  <Components.Label className="text-foreground mb-1 block text-sm font-medium">
                    {group?.label}
                  </Components.Label>

                  {variant === "dropdown" ? (
                    <div className="flex flex-col gap-2">
                      {group?.multiple ? (
                        <DropdownMenu modal={false}>
                          <DropdownMenuTrigger asChild>
                            <Components.Button
                              variant="outline"
                              className="text-muted-foreground bg-background hover:bg-background mt-2 h-9 w-full justify-between font-normal"
                            >
                              <span className="truncate">
                                {draft[key]?.length > 0
                                  ? `${draft[key].length} Item selected`
                                  : `Select ${group?.label}`}
                              </span>
                              <ChevronDown className="h-4 w-4 opacity-50" />
                            </Components.Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            portal={false}
                            className="bg-background z-[60] max-h-80 w-104"
                            onScroll={(event) => {
                              const target = event.currentTarget;
                              const isNearBottom =
                                target.scrollTop + target.clientHeight >= target.scrollHeight - 48;

                              if (isNearBottom && group?.hasMore && !group?.isFetchingMore) {
                                group?.onLoadMore?.();
                              }
                            }}
                          >
                            {group?.onSearch && (
                              <div
                                className="bg-background sticky top-0 z-10 p-1"
                                onClick={(event) => event.stopPropagation()}
                                onKeyDown={(event) => event.stopPropagation()}
                              >
                                <Components.Input
                                  value={group.searchValue ?? ""}
                                  onChange={(event) => group.onSearch?.(event.target.value)}
                                  placeholder={group.searchPlaceholder ?? `Search ${group.label}`}
                                  className="h-8"
                                />
                              </div>
                            )}

                            {group?.isLoading ? (
                              <div className="text-muted-foreground flex items-center gap-2 px-2 py-3 text-sm">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Loading options
                              </div>
                            ) : group?.options?.length === 0 ? (
                              <div className="text-muted-foreground px-2 py-3 text-sm">
                                No options found
                              </div>
                            ) : null}

                            {group?.options?.map((option) => (
                              <DropdownMenuCheckboxItem
                                key={option}
                                checked={draft[key]?.includes(option)}
                                onCheckedChange={() => toggleValue(key, option)}
                                onSelect={(e) => e.preventDefault()}
                              >
                                {option}
                              </DropdownMenuCheckboxItem>
                            ))}

                            {group?.isFetchingMore && (
                              <div className="text-muted-foreground flex items-center gap-2 px-2 py-2 text-sm">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Loading more
                              </div>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        <Components.Select
                          value={selectedValue ?? ""}
                          onValueChange={(value) => toggleValue(key, value)}
                        >
                          <Components.SelectTrigger className="mt-2 h-9 w-full">
                            <Components.SelectValue placeholder={`Select ${group?.label}`} />
                          </Components.SelectTrigger>
                          <Components.SelectContent className="bg-background w-104">
                            {group?.options?.map((option) => (
                              <Components.SelectItem key={option} value={option}>
                                {option}
                              </Components.SelectItem>
                            ))}
                          </Components.SelectContent>
                        </Components.Select>
                      )}

                      {/* Badges */}
                      {group?.showBadge && draft[key]?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {draft[key].map((option) => (
                            <Badge
                              key={option}
                              variant="secondary"
                              className="bg-muted flex items-center gap-1 px-2 py-0.5 font-normal"
                            >
                              {option}
                              <button
                                onClick={() => toggleValue(key, option)}
                                className="hover:bg-muted-foreground/20 rounded-full p-0.5 transition-colors"
                                type="button"
                              >
                                <X className="text-muted-foreground h-3 w-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : variant === "radio" ? (
                    <div className="mt-1 flex flex-col gap-1">
                      {group?.options?.map((option) => {
                        const checked = selectedValue === option;
                        const id = `filter-${key}-${option}`;

                        return (
                          <label
                            key={option}
                            htmlFor={id}
                            className="flex h-6 cursor-pointer items-center gap-2"
                          >
                            <input
                              id={id}
                              type="radio"
                              name={`filter-${key}`}
                              checked={checked}
                              onChange={() => toggleValue(key, option)}
                              className="h-4 w-4 accent-blue-950"
                            />
                            <span className="text-muted-foreground text-sm">{option}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-1 flex flex-col gap-1">
                      {group?.options?.map((option) => {
                        const checked = draft[key]?.includes(option);

                        const id = `filter-${key}-${option}`;
                        return (
                          <label
                            key={option}
                            htmlFor={id}
                            className="flex h-6 cursor-pointer items-center gap-2"
                          >
                            <Components.Checkbox
                              id={id}
                              checked={checked}
                              onCheckedChange={() => toggleValue(key, option)}
                            />
                            <span className="text-muted-foreground text-sm">{option}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Footer ─────────────────────────────────── */}
        <Components.SheetFooter className="flex-row justify-end gap-4 border-t px-4 py-4">
          <Components.Button variant="outline" size="lg" onClick={handleReset}>
            Reset Filters
          </Components.Button>
          <Components.Button
            size="lg"
            className="bg-blue-950 text-neutral-50 hover:bg-blue-900"
            onClick={handleApply}
          >
            Apply Filters
          </Components.Button>
        </Components.SheetFooter>
      </Components.SheetContent>
    </Components.Sheet>
  );
}
