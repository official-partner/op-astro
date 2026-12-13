/* Where a link in a rich text goes (Sam, Dec 13: « le link est pas facile à modifier pour le client »): a page of the
   site picked in a list (src/cms/model.mjs, LINKS), or any other address typed (a web page, an email, a phone). The
   client never writes HTML: they choose words in the text, press the link button, pick where it goes. */
import { useState } from "react";
import { Select, Stack, Text, TextInput } from "@sanity/ui";
import { set, unset, type StringInputProps } from "sanity";
import { LINKS } from "../src/cms/model.mjs";

const OTHER = "__other";

export function LinkInput(props: StringInputProps) {
  const { value = "", onChange, elementProps } = props;
  const known = LINKS.some((l: { href: string }) => l.href === value);
  const [other, setOther] = useState(Boolean(value) && !known);
  const choice = other ? OTHER : known ? value : "";
  return (
    <Stack gap={3}>
      <Select
        value={choice}
        onChange={(e) => {
          const v = e.currentTarget.value;
          if (v === OTHER) {
            setOther(true);
            return;
          }
          setOther(false);
          onChange(v ? set(v) : unset());
        }}
      >
        <option value="">Choose where the link goes</option>
        {LINKS.map((l: { title: string; href: string }) => (
          <option key={l.href} value={l.href}>
            {l.title}
          </option>
        ))}
        <option value={OTHER}>Another address</option>
      </Select>
      {other && (
        <Stack gap={2}>
          <TextInput
            {...elementProps}
            value={value}
            placeholder="https://…, mailto:…, tel:… or /a-page"
            onChange={(e) => {
              const v = e.currentTarget.value.trim();
              onChange(v ? set(v) : unset());
            }}
          />
          <Text size={1} muted>
            A web page, an email (mailto:), a phone (tel:) or a page of this site (/…).
          </Text>
        </Stack>
      )}
    </Stack>
  );
}
