import { motion } from "framer-motion";
import { memo } from "react";
import { cn } from "../../utils/cn";

const getCellBorderClasses = (rowIndex, columnIndex) =>
  cn(
    rowIndex % 3 === 0 ? "border-t-2" : "border-t",
    columnIndex % 3 === 0 ? "border-l-2" : "border-l",
    rowIndex === 8 && "border-b-2",
    columnIndex === 8 && "border-r-2",
  );

function SudokuCell({
  candidateValue,
  columnIndex,
  inputRef,
  isActive = false,
  isBacktracking = false,
  isDecision = false,
  isEntryCorrect = false,
  isEntryWrong = false,
  isExplored = false,
  isFixed = false,
  isInvalid = false,
  isMatchingValue = false,
  isPeer = false,
  isReadOnly = false,
  isRelated = false,
  onChange,
  onFocus,
  onKeyDown,
  rowIndex,
  tabIndex,
  value,
}) {
  const hasValue = Boolean(value);
  const shouldShake = (isInvalid || isEntryWrong || isBacktracking) && hasValue;

  return (
    <motion.div
      animate={{
        opacity: 1,
        scale: isActive || isDecision ? 1.035 : 1,
      }}
      className={cn(
        "relative aspect-square min-h-0 min-w-0 border-foreground/75 bg-panel/90",
        "transition-colors duration-200",
        isFixed && "bg-panel-strong/90",
        isRelated && "bg-primary/[0.08]",
        isPeer && "bg-warning/10",
        isExplored && "bg-primary/15",
        isDecision && "bg-warning/20",
        isMatchingValue && "bg-accent/15",
        isEntryCorrect && "bg-accent/15 ring-2 ring-accent/0",
        (isInvalid || isEntryWrong || isBacktracking) &&
          "bg-danger/25 ring-2 ring-danger/60",
        getCellBorderClasses(rowIndex, columnIndex),
      )}
      initial={{ opacity: 0, scale: 0.94 }}
      transition={{
        delay: (rowIndex * 9 + columnIndex) * 0.003,
        duration: 0.16,
        ease: "easeOut",
      }}
    >
      <motion.span
        animate={{ opacity: isActive ? 1 : 0 }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-[3px] rounded-md ring-2 ring-primary ring-offset-1 ring-offset-panel"
        transition={{ duration: 0.14 }}
      />
      <motion.span
        animate={{ opacity: isDecision ? 1 : 0 }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-[5px] rounded-md ring-2 ring-warning"
        transition={{ duration: 0.14 }}
      />
      <motion.span
        animate={{ opacity: isExplored ? 1 : 0 }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-1 rounded bg-primary/10"
        transition={{ duration: 0.14 }}
      />
      <motion.input
        animate={
          shouldShake
            ? { x: [0, -2, 2, -1, 1, 0] }
            : { x: 0 }
        }
        aria-invalid={isInvalid || isEntryWrong}
        aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}${
          isEntryCorrect ? ", correct" : isEntryWrong ? ", wrong" : ""
        }`}
        aria-readonly={isReadOnly}
        className={cn(
          "relative z-10 size-full min-w-0 bg-transparent text-center",
          "text-xl font-bold text-foreground caret-primary outline-none sm:text-2xl lg:text-3xl",
          "placeholder:text-muted-foreground/40 disabled:cursor-not-allowed",
          "read-only:cursor-default",
          hasValue && "drop-shadow-sm",
          isFixed && "text-primary/90",
          (isInvalid || isEntryWrong || isBacktracking) && !isFixed && "text-danger",
          isEntryCorrect && !isFixed && !isInvalid && !isBacktracking && "text-accent",
          isDecision && !isInvalid && !isBacktracking && "text-warning",
          isMatchingValue &&
            !isEntryCorrect &&
            !isEntryWrong &&
            !isInvalid &&
            !isBacktracking &&
            "text-accent",
        )}
        inputMode="numeric"
        maxLength={1}
        onChange={onChange}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        pattern="[1-9]*"
        readOnly={isReadOnly}
        ref={inputRef}
        tabIndex={tabIndex}
        transition={{ duration: 0.24 }}
        value={value || ""}
      />
      {candidateValue ? (
        <motion.span
          animate={{ opacity: [0.6, 1, 0.6] }}
          aria-hidden="true"
          className="pointer-events-none absolute right-1 top-1 rounded px-1 text-[0.55rem] font-bold leading-4 text-primary"
          transition={{ duration: 0.8, repeat: Infinity }}
        >
          {candidateValue}
        </motion.span>
      ) : null}
      {isInvalid || isEntryWrong || isBacktracking ? (
        <motion.span
          animate={{ opacity: [0.35, 0.65, 0.35] }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-1 rounded bg-danger/15"
          transition={{ duration: 1.25, repeat: Infinity }}
        />
      ) : null}
    </motion.div>
  );
}

function areCellPropsEqual(previous, next) {
  return (
    previous.candidateValue === next.candidateValue &&
    previous.columnIndex === next.columnIndex &&
    previous.isActive === next.isActive &&
    previous.isBacktracking === next.isBacktracking &&
    previous.isDecision === next.isDecision &&
    previous.isEntryCorrect === next.isEntryCorrect &&
    previous.isEntryWrong === next.isEntryWrong &&
    previous.isExplored === next.isExplored &&
    previous.isFixed === next.isFixed &&
    previous.isInvalid === next.isInvalid &&
    previous.isMatchingValue === next.isMatchingValue &&
    previous.isPeer === next.isPeer &&
    previous.isReadOnly === next.isReadOnly &&
    previous.isRelated === next.isRelated &&
    previous.rowIndex === next.rowIndex &&
    previous.tabIndex === next.tabIndex &&
    previous.value === next.value
  );
}

export default memo(SudokuCell, areCellPropsEqual);
