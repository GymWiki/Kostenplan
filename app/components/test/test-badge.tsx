// Kleine badge op publieke rekentools van een testaccount, zodat niemand ze voor echt aanziet.
export function TestBadge() {
  return (
    <p data-test-badge className="fixed bottom-2 left-2 z-50 rounded-md bg-indigo-700 px-2 py-1 text-xs font-semibold text-white">
      Test
    </p>
  );
}
