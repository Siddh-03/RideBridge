import React from "react";
import { Helmet } from "react-helmet";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

const principles = [
  {
    title: "Share the cost, nothing more",
    text: "There is no platform fee and no commission. The price on a ride is the driver's running cost divided between the people in the vehicle.",
  },
  {
    title: "People decide, not an algorithm",
    text: "Drivers choose who rides with them. Riders choose whose car they get into. Nobody is matched automatically.",
  },
  {
    title: "Know who is in the car",
    text: "ID numbers are checked at sign-up, profiles carry ratings from past trips, and every trip has an SOS button.",
  },
  {
    title: "Fewer vehicles on the same road",
    text: "Two people who share one car for a daily commute take one vehicle off that route every working day.",
  },
];

const comparison = [
  ["Who drives", "A commuter making the trip anyway", "A driver working for fares"],
  ["Price", "Running cost split per seat, set by the driver", "Set by the company, can surge"],
  ["Platform fee", "None", "Commission on every ride"],
  ["Who confirms the seat", "The driver, after seeing your request", "Assigned automatically"],
  ["Payment", "Directly between rider and driver", "Through the app"],
];

const AboutPage = () => {
  const { user } = useAuth();

  return (
    <>
      <Helmet>
        <title>About - RideBridge</title>
        <meta
          name="description"
          content="RideBridge connects commuters who travel the same routes so they can share a vehicle and split the cost."
        />
      </Helmet>

      <div className="container mx-auto py-8 md:py-12">
        <div className="max-w-2xl">
          <h1 className="page-title">About RideBridge</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-ink">
            Every day people drive to work with empty seats while others on the same road pay for
            cabs or squeeze into crowded buses. RideBridge puts the two together.
          </p>
          <p className="mt-3 leading-relaxed text-soft">
            Drivers list the route they are already driving and the seats they have free. Riders
            search for their route and ask for a seat. The two agree on a pickup point in chat,
            travel together and split the running cost. That is all the platform does, and it is
            not a taxi service.
          </p>
        </div>

        <section className="mt-12">
          <h2 className="text-xl font-bold text-ink">What we hold to</h2>
          <dl className="mt-4 grid gap-x-12 border-t border-line md:grid-cols-2">
            {principles.map((item) => (
              <div key={item.title} className="border-b border-line py-4">
                <dt className="text-base font-bold text-ink">{item.title}</dt>
                <dd className="mt-1 text-[15px] leading-relaxed text-soft">{item.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="how-we-are-different" className="mt-12 scroll-mt-24">
          <h2 className="text-xl font-bold text-ink">How this differs from a cab app</h2>
          <div className="relative mt-4 overflow-x-auto">
            <table className="w-full min-w-[34rem] border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-ink text-[13px] text-soft">
                  <th scope="col" className="w-1/4 py-2 pr-4 font-semibold">
                    <span className="sr-only">Topic</span>
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">RideBridge</th>
                  <th scope="col" className="py-2 font-semibold">A cab app</th>
                </tr>
              </thead>
              <tbody>
                {comparison.map(([topic, ours, theirs]) => (
                  <tr key={topic} className="border-b border-line align-top">
                    <th scope="row" className="py-3 pr-4 font-semibold text-ink">{topic}</th>
                    <td className="py-3 pr-4 text-ink">{ours}</td>
                    <td className="py-3 text-soft">{theirs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild variant="brand">
            <Link to={user ? "/search" : "/signup"}>{user ? "Find a ride" : "Create an account"}</Link>
          </Button>
          <Button asChild variant="quiet">
            <Link to="/contact">Contact us</Link>
          </Button>
        </div>
      </div>
    </>
  );
};

export default AboutPage;
