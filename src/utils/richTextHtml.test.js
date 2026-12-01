import { getRichTextHtml, sanitizeRichTextHtml } from './richTextHtml';

describe('rich text sanitising', () => {
  it('keeps ordinary formatting', () => {
    const html = '<h3>Title</h3><p><strong>Bold</strong> <em>it</em> <u>u</u></p><ul><li>one</li></ul>'
      + '<a href="https://who.int">link</a>';
    expect(sanitizeRichTextHtml(html)).toBe(html);
  });

  it('removes script, event handlers and javascript: URLs', () => {
    const out = sanitizeRichTextHtml(
      '<img src=x onerror="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)">x</a>'
      + '<svg onload="alert(4)"></svg><iframe src="https://evil"></iframe><p style="x">p</p>',
    );
    expect(out).not.toMatch(/onerror|onload|<script|javascript:|<iframe|style=/i);
    expect(out).toContain('<p>p</p>');
  });

  it('cannot be bypassed with entity-encoded markup', () => {
    const out = getRichTextHtml('&lt;img src=x onerror=alert(1)&gt;&lt;b&gt;ok&lt;/b&gt;');
    expect(out).not.toMatch(/onerror/i);
    expect(out).toContain('<b>ok</b>');
  });
});
