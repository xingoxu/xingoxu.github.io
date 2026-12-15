// biome-ignore lint/suspicious/noShadowRestrictedNames: <explanation>
import { h } from 'hastscript';
import { visit } from 'unist-util-visit';

export function parseDirectiveNode() {
  return (tree, { data }) => {
    visit(tree, function (node) {
      if (
        node.type === 'containerDirective' ||
        node.type === 'leafDirective' ||
        node.type === 'textDirective'
      ) {
        const data =
          node.data || (node.data = {});
        node.attributes = node.attributes || {};
        if (
          node.children.length > 0 &&
          node.children[0].data &&
          node.children[0].data.directiveLabel
        ) {
          // Add a flag to the node to indicate that it has a directive label
          node.attributes['has-directive-label'] =
            true;
        }
        const hast = h(
          node.name,
          node.attributes,
        );

        data.hName = hast.tagName;
        data.hProperties = hast.properties;
      }
    });
  };
}

// remark-directive 4 accepts non-ASCII and numeric names. Keep ordinary prose
// such as _(:3」∠)_ and _(:з」∠)_ as text, as it was before the upgrade.
export function restoreLegacyDirectiveText() {
  return (tree, file) => {
    visit(
      tree,
      'textDirective',
      (node, index, parent) => {
        if (/^[a-z][a-z0-9_-]*$/i.test(node.name))
          return;
        const start = node.position?.start.offset;
        const end = node.position?.end.offset;
        if (
          !parent ||
          index === undefined ||
          start === undefined ||
          end === undefined
        )
          return;
        parent.children[index] = {
          type: 'text',
          value: String(file.value).slice(
            start,
            end,
          ),
          position: node.position,
        };
      },
    );
  };
}
