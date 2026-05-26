interface StepProgressProps {
  currentStep: number; // 1-4
}

const STEPS = ["정보 입력", "IPFS 업로드", "블록체인 등록", "완료"];

export function StepProgress({ currentStep }: StepProgressProps) {
  return (
    <div className="flex items-center justify-between mb-10 px-2">
      {STEPS.map((label, idx) => {
        const stepNum = idx + 1;
        const done = stepNum < currentStep;
        const active = stepNum === currentStep;
        return (
          <div key={label} className="flex items-center flex-1">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`flex items-center gap-1 text-label-lg font-semibold transition-colors ${
                  done
                    ? "text-[#00c853]"
                    : active
                    ? "text-secondary"
                    : "text-on-surface-variant"
                }`}
              >
                {done ? (
                  <span
                    className="material-symbols-outlined text-[20px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    check_circle
                  </span>
                ) : (
                  <span className="material-symbols-outlined text-[20px]">
                    {`counter_${stepNum}`}
                  </span>
                )}
                <span className="hidden sm:inline">{label}</span>
              </div>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={`h-px flex-1 mx-2 transition-colors ${
                  done ? "bg-[#00c853]/50" : "bg-outline-variant"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
