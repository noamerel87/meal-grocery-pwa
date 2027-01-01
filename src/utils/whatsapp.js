/**
 * Formats the shopping list into a clean Hebrew RTL WhatsApp message
 * grouped by supermarket category (excluding already checked items).
 */

export function formatShoppingListForWhatsApp(shoppingData) {
  const lines = ['🛒 *רשימת קניות*'];
  let totalUnchecked = 0;

  for (const group of shoppingData.groups) {
    const unchecked = group.items.filter((item) => !item.checked);
    if (unchecked.length === 0) continue;

    lines.push('');
    lines.push(`${group.emoji} *${group.label}*`);
    for (const item of unchecked) {
      const qtyPart = item.amountText ? ` — ${item.amountText}` : '';
      lines.push(`▫️ ${item.name}${qtyPart}`);
      totalUnchecked += 1;
    }
  }

  if (totalUnchecked === 0) {
    return '🛒 *רשימת קניות*\nאין כרגע מצרכים פתוחים לקנייה ✨';
  }

  lines.push('');
  lines.push(`סה״כ ${totalUnchecked} פריטים לקנייה`);
  return lines.join('\n');
}

export async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
