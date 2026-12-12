import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { Button } from "@/components/ui/button";

const NotFoundPage = () => (
  <>
    <Helmet>
      <title>Page not found - RideBridge</title>
    </Helmet>
    <div className="container mx-auto py-16 md:py-24">
      <p className="tnum text-sm font-semibold text-soft">Error 404</p>
      <h1 className="page-title mt-1">We can't find that page</h1>
      <p className="mt-3 max-w-md leading-relaxed text-soft">
        The link may be old, or the ride it pointed to has been removed. You can search for rides
        or go back to the home page.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="brand">
          <Link to="/search">Find a ride</Link>
        </Button>
        <Button asChild variant="quiet">
          <Link to="/">Back to home</Link>
        </Button>
      </div>
    </div>
  </>
);

export default NotFoundPage;
