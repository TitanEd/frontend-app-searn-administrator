import DOMPurify from 'dompurify';

/**
 * Decode HTML entities (e.g. &lt;strong&gt;) so API/stored rich text renders as markup.
 * @param {string} html
 */
export const decodeHtmlEntities = (html) => {
  if (typeof html !== 'string' || !html) {
    return '';
  }

  if (typeof document === 'undefined') {
    return html;
  }

  const textarea = document.createElement('textarea');
  textarea.innerHTML = html;
  return textarea.value;
};

// Links in rich text open in a new tab without giving the opened page access to this one.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

/**
 * Remove scripts, event handlers (onerror=...), javascript: URLs, iframes, forms, etc.,
 * keeping ordinary formatting. Every rich-text value must pass through this before it is
 * inserted with dangerouslySetInnerHTML.
 * @param {string} html
 */
export const sanitizeRichTextHtml = (html) => {
  if (typeof html !== 'string' || !html) {
    return '';
  }
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['style'],
  });
};

/**
 * Stored rich text (entities decoded) made safe for rendering.
 * @param {string} html
 */
export const getRichTextHtml = (html) => sanitizeRichTextHtml(decodeHtmlEntities(html));
