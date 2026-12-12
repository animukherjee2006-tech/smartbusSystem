export default function SeatSelector({
  capacity = 40,
  bookedSeats = [],
  selectedSeats = [],
  onToggleSeat,
  maxSelect = 10,
}) {
  const bookedSet = new Set(bookedSeats);
  const selectedSet = new Set(selectedSeats);

  const rows = [];
  for (let i = 1; i <= capacity; i += 4) {
    rows.push([i, i + 1, i + 2, i + 3].filter((n) => n <= capacity));
  }

  const renderSeatButton = (seatNum) => {
    const isBooked = bookedSet.has(seatNum);
    const isSelected = selectedSet.has(seatNum);

    let cls = 'bg-white border-slate-300 text-slate-700 hover:border-indigo-500 hover:bg-indigo-50';
    if (isBooked) {
      cls = 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed';
    } else if (isSelected) {
      cls = 'bg-indigo-600 border-indigo-700 text-white shadow-sm';
    }

    const disabled = isBooked || (!isSelected && selectedSeats.length >= maxSelect);

    return (
      <button
        key={seatNum}
        type="button"
        disabled={disabled}
        onClick={() => onToggleSeat(seatNum)}
        title={isBooked ? `Seat ${seatNum} (Booked)` : `Seat ${seatNum}`}
        className={`w-10 h-10 rounded-lg border text-xs font-semibold transition flex items-center justify-center ${cls}`}
      >
        {seatNum}
      </button>
    );
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded border border-slate-300 bg-white inline-block" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded border border-indigo-700 bg-indigo-600 inline-block" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded border border-slate-300 bg-slate-200 inline-block" />
            Booked
          </span>
        </div>
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Driver Cabin (Front)
        </span>
      </div>

      <div className="space-y-2.5 max-w-xs mx-auto">
        {rows.map((row, idx) => (
          <div key={idx} className="flex items-center justify-between gap-3">
            <div className="flex gap-2">
              {row.slice(0, 2).map((s) => renderSeatButton(s))}
            </div>
            <div className="w-6 text-center text-[10px] text-slate-400 font-medium">
              {idx + 1}
            </div>
            <div className="flex gap-2">
              {row.slice(2, 4).map((s) => renderSeatButton(s))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
