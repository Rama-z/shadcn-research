// import {
//   type ColumnDef,
//   type ColumnFiltersState,
//   type SortingState,
//   type VisibilityState,
//   flexRender,
//   getCoreRowModel,
//   getFilteredRowModel,
//   getPaginationRowModel,
//   getSortedRowModel,
//   useReactTable,
// } from "@tanstack/react-table";
// import {
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableHeader,
//   TableRow,
// } from "@/components/ui/table";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Skeleton } from "@/components/ui/skeleton";
// import {
//   ChevronLeft,
//   ChevronRight,
//   ChevronsLeft,
//   ChevronsRight,
//   Search,
//   SlidersHorizontal,
// } from "lucide-react";
// import { useState } from "react";

// interface DataTableProps<TData, TValue> {
//   columns: ColumnDef<TData, TValue>[];
//   data: TData[];
//   isLoading?: boolean;
//   searchKey?: string;
//   searchPlaceholder?: string;
//   toolbar?: React.ReactNode;
// }

// export function DataTable<TData, TValue>({
//   columns,
//   data,
//   isLoading,
//   searchKey,
//   searchPlaceholder = "Search...",
//   toolbar,
// }: DataTableProps<TData, TValue>) {
//   const [sorting, setSorting] = useState<SortingState>([]);
//   const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
//   const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
//   const [rowSelection, setRowSelection] = useState({});

//   const table = useReactTable({
//     data,
//     columns,
//     onSortingChange: setSorting,
//     onColumnFiltersChange: setColumnFilters,
//     getCoreRowModel: getCoreRowModel(),
//     getPaginationRowModel: getPaginationRowModel(),
//     getSortedRowModel: getSortedRowModel(),
//     getFilteredRowModel: getFilteredRowModel(),
//     onColumnVisibilityChange: setColumnVisibility,
//     onRowSelectionChange: setRowSelection,
//     state: {
//       sorting,
//       columnFilters,
//       columnVisibility,
//       rowSelection,
//     },
//   });

//   if (isLoading) {
//     return (
//       <div className="space-y-4">
//         <div className="flex items-center justify-between">
//           <Skeleton className="h-9 w-[300px]" />
//           <Skeleton className="h-9 w-[100px]" />
//         </div>
//         <div className="rounded-xl border">
//           {Array.from({ length: 5 }).map((_, i) => (
//             <div key={i} className="flex items-center gap-4 border-b p-4 last:border-b-0">
//               <Skeleton className="h-4 w-4" />
//               <Skeleton className="h-4 flex-1" />
//               <Skeleton className="h-4 w-24" />
//               <Skeleton className="h-4 w-20" />
//               <Skeleton className="h-4 w-16" />
//             </div>
//           ))}
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="space-y-4">
//       {/* Toolbar */}
//       <div className="flex items-center justify-between gap-4">
//         {searchKey && (
//           <div className="relative max-w-sm flex-1">
//             <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
//             <Input
//               placeholder={searchPlaceholder}
//               value={(table.getColumn(searchKey)?.getFilterValue() as string) ?? ""}
//               onChange={(event) => table.getColumn(searchKey)?.setFilterValue(event.target.value)}
//               className="pl-9"
//             />
//           </div>
//         )}
//         <div className="flex items-center gap-2">
//           {toolbar}
//           <Button variant="outline" size="sm" className="gap-2">
//             <SlidersHorizontal className="h-4 w-4" />
//             View
//           </Button>
//         </div>
//       </div>

//       {/* Table */}
//       <div className="overflow-hidden rounded-xl border">
//         <Table>
//           <TableHeader>
//             {table.getHeaderGroups().map((headerGroup) => (
//               <TableRow key={headerGroup.id} className="bg-muted/50 hover:bg-muted/50">
//                 {headerGroup.headers.map((header) => (
//                   <TableHead key={header.id} className="font-semibold">
//                     {header.isPlaceholder
//                       ? null
//                       : flexRender(header.column.columnDef.header, header.getContext())}
//                   </TableHead>
//                 ))}
//               </TableRow>
//             ))}
//           </TableHeader>
//           <TableBody>
//             {table.getRowModel().rows?.length ? (
//               table.getRowModel().rows.map((row) => (
//                 <TableRow
//                   key={row.id}
//                   data-state={row.getIsSelected() && "selected"}
//                   className="group"
//                 >
//                   {row.getVisibleCells().map((cell) => (
//                     <TableCell key={cell.id}>
//                       {flexRender(cell.column.columnDef.cell, cell.getContext())}
//                     </TableCell>
//                   ))}
//                 </TableRow>
//               ))
//             ) : (
//               <TableRow>
//                 <TableCell colSpan={columns.length} className="h-32 text-center">
//                   <div className="flex flex-col items-center gap-2 text-muted-foreground">
//                     <Search className="h-8 w-8" />
//                     <p className="text-sm font-medium">No results found</p>
//                     <p className="text-xs">Try adjusting your search or filters</p>
//                   </div>
//                 </TableCell>
//               </TableRow>
//             )}
//           </TableBody>
//         </Table>
//       </div>

//       {/* Pagination */}
//       <div className="flex items-center justify-between">
//         <p className="text-sm text-muted-foreground">
//           {table.getFilteredSelectedRowModel().rows.length} of{" "}
//           {table.getFilteredRowModel().rows.length} row(s) selected
//         </p>
//         <div className="flex items-center gap-1">
//           <Button
//             variant="outline"
//             size="icon"
//             className="h-8 w-8"
//             onClick={() => table.setPageIndex(0)}
//             disabled={!table.getCanPreviousPage()}
//           >
//             <ChevronsLeft className="h-4 w-4" />
//           </Button>
//           <Button
//             variant="outline"
//             size="icon"
//             className="h-8 w-8"
//             onClick={() => table.previousPage()}
//             disabled={!table.getCanPreviousPage()}
//           >
//             <ChevronLeft className="h-4 w-4" />
//           </Button>
//           <span className="px-3 text-sm text-muted-foreground">
//             Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
//           </span>
//           <Button
//             variant="outline"
//             size="icon"
//             className="h-8 w-8"
//             onClick={() => table.nextPage()}
//             disabled={!table.getCanNextPage()}
//           >
//             <ChevronRight className="h-4 w-4" />
//           </Button>
//           <Button
//             variant="outline"
//             size="icon"
//             className="h-8 w-8"
//             onClick={() => table.setPageIndex(table.getPageCount() - 1)}
//             disabled={!table.getCanNextPage()}
//           >
//             <ChevronsRight className="h-4 w-4" />
//           </Button>
//         </div>
//       </div>
//     </div>
//   );
// }
