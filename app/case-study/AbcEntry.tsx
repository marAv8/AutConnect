"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { getClinicalHelpContent } from "@/app/libs/clinicalHelp";
import { ContextualHelp } from "@/components/ContextualHelp";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const columns = [
  {
    key: "antecedent",
    title: "Antecedent",
    helpKey: "Antecedent",
  },
  {
    key: "behavior",
    title: "Behavior",
    helpKey: "Behavior",
  },
  {
    key: "consequence",
    title: "Consequence",
    helpKey: "Consequence",
  },
] as const;

// Uncontrolled, unnamed inputs. No data model, submit handler or persistence.
export function AbcEntry({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState(1);
  const addRow = () => setRows((count) => count + 1);
  return (
    <div className="add-note-form">
      <div className="mb-6 flex items-center">
        <button type="button" onClick={onClose} className="back-link">
          Client
        </button>
      </div>

      <div className="grid gap-8">
        <div className="grid gap-2 text-center">
          <h2 className="m-0 text-[1.45rem] font-semibold text-foreground/80">A-B-C Data</h2>
        </div>

        <div className="grid gap-7">
          {Array.from({ length: rows }, (_, rowIndex) => (
            <div key={rowIndex} className="grid gap-5 border-t border-black/8 pt-5 md:grid-cols-3">
              {columns.map((column) => (
                <div key={column.key} className="grid gap-2 text-center">
                  <h3 className="m-0 inline-flex justify-center text-[1.25rem] font-semibold text-foreground/78">
                    <ContextualHelp
                      {...getClinicalHelpContent(column.helpKey)!}
                      label={column.title}
                    />
                  </h3>
                  <Textarea
                    aria-label={`${column.title} row ${rowIndex + 1}`}
                    autoComplete="off"
                    spellCheck={false}
                    className="min-h-[180px] resize-none p-4 text-[1rem]"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="mt-auto grid gap-4">
          <div className="flex flex-nowrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={addRow}
              aria-label="Add A-B-C data row"
              title="Add another observation"
              className="material-control more-icon-control dashboard-round-icon-control"
            >
              <Plus aria-hidden="true" size={25} strokeWidth={2} />
            </button>

            <Button
              type="button"
              disabled
              aria-describedby="abc-preview"
              className="add-note-primary-control px-10 py-3 text-base"
            >
              Save Observation
            </Button>
          </div>
          <small id="abc-preview">Fictional preview only. A-B-C data cannot be submitted.</small>
        </div>
      </div>
    </div>
  );
}
