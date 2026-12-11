import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { MapPinOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/ui/EmptyState";

const NotFoundPage = () => (
  <>
    <Helmet>
      <title>Page not found - RideBridge</title>
    </Helmet>
    <div className="container mx-auto max-w-2xl px-4 py-20">
      <EmptyState
        icon={MapPinOff}
        title="This road doesn't go anywhere"
        description="The page you're looking for has moved or never existed. Let's get you back on route."
        action={
          <>
            <Button asChild variant="brand">
              <Link to="/">Back to home</Link>
            </Button>
            <Button asChild variant="quiet">
              <Link to="/search">Find a ride</Link>
            </Button>
          </>
        }
      />
    </div>
  </>
);

export default NotFoundPage;
