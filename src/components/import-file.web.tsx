import { Button } from '@/components/button';

export function ImportFileButton({ onText }: { onText: (filename: string, text: string) => void }) {
  function choose() {
    if (typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv,text/csv,.json,application/json';
    input.ariaLabel = 'Import questions file';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      void file.text().then((text) => onText(file.name, text));
    };
    input.click();
  }

  return <Button label="Choose file" onPress={choose} accessibilityHint="Reads a CSV or JSON file" />;
}
