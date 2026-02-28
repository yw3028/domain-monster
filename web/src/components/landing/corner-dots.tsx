import { useSyncExternalStore } from "react";

const useMediaQuery = (query: string) => {
  return useSyncExternalStore(
    (onStoreChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onStoreChange);
      return () => media.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
};

export const CornerDots = ({
  bottom = true,
  top = true,
  offset: offsetProp = -4,
}: {
  bottom?: boolean;
  top?: boolean;
  offset?: number;
}) => {
  const bottomLeft = bottom;
  const bottomRight = bottom;
  const topLeft = top;
  const topRight = top;
  const isNotLarge = useMediaQuery("(max-width: 1280px)");
  const offset = isNotLarge ? -1 : offsetProp;
  const positions = [
    { top: offset, left: offset },
    { top: offset, right: offset },
    { bottom: offset, left: offset },
    { bottom: offset, right: offset },
  ];
  return (
    <>
      {[topLeft, topRight, bottomLeft, bottomRight].map((dot, index) => {
        if (!dot) return null;
        return (
          <div
            key={index}
            className={`absolute size-2 bg-gray-900 top-[${offset}px] left-[${offset}px]`}
            style={positions[index]}
          />
        );
      })}
    </>
  );
};
