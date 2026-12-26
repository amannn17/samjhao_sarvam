import { TalkScreen } from "@/components/TalkScreen";
import { fixedDeposit } from "@/lessons/fixed-deposit";

export default function Page() {
  return (
    <TalkScreen
      title={fixedDeposit.title}
      opening={fixedDeposit.opening.show}
      ideas={fixedDeposit.ideas.length}
    />
  );
}
