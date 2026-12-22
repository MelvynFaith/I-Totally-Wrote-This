const files = import.meta.glob<string>("./assets/*.{gif,png}", {
  eager: true, query: "?url", import: "default",
});

type Pose = "Idle" | "Angry" | "Frustrated" | "Sus" | "Smirk" | "Objection" | "IdleClown" | "Happy" | "NervousClown";

export function Portrait({ pose }: { pose: Pose }) {
  const path = "./assets/" + pose;
  return (
    <picture key={pose}>
      <source media="(prefers-reduced-motion: reduce)" srcSet={files[path + ".png"]} />
      <img src={files[path + ".gif"]} alt="" />
    </picture>
  );
}
