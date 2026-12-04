import { memo } from "react";
import Markdown from "react-native-markdown-display";

type Props = {
  texto: string;
  reglas: Record<string, () => null>;
  interprete: object;
  propsFijas: object;
  alPresionarEnlace: (url: string) => boolean;
  estilo: object;
};

function BloqueDeMarkdownBase({
  texto,
  reglas,
  interprete,
  propsFijas,
  alPresionarEnlace,
  estilo,
}: Props) {
  return (
    <Markdown
      rules={reglas}
      markdownit={interprete}
      {...propsFijas}
      onLinkPress={alPresionarEnlace}
      style={estilo}
    >
      {texto}
    </Markdown>
  );
}

export const BloqueDeMarkdown = memo(BloqueDeMarkdownBase);
