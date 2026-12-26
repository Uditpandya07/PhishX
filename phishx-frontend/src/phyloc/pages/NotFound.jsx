import { Link } from "react-router-dom";
import { Empty } from "../components/ui";
import { Page } from "../components/Shell";

export default function NotFound() {
  return (
    <Page title="Page not found">
      <Empty title="There is nothing at this address">
        Go back to the <Link to="/">overview</Link> or look through your <Link to="/history">history</Link>.
      </Empty>
    </Page>
  );
}
