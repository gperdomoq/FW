import { createElement } from "react";
import type { SVGProps } from "react";

function IconStub(props: SVGProps<SVGSVGElement>) {
  return createElement("svg", { ...props, "aria-hidden": "true" });
}

const lucideReactMock = new Proxy(
  {},
  {
    get: () => IconStub,
  },
);

export default lucideReactMock;