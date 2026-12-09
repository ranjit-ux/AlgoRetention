
import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Check,
  LoaderCircle,
  Plus,
  Search,
  Save,
  X,
  ArrowUpRight,
} from "lucide-react";

import {
  getTargetCompanies,
  updateTargetCompanies,
} from "@/services/brainApi";

const MAX_COMPANIES = 20;

const POPULAR_COMPANIES = [
  "Google",
  "Amazon",
  "Microsoft",
  "Meta",
  "Apple",
  "NVIDIA",
  "Adobe",
  "Atlassian",
  "Uber",
  "Flipkart",
  "Walmart",
  "Salesforce",
  "Oracle",
  "Intuit",
  "ServiceNow",
  "Cisco",
  "Qualcomm",
  "Samsung",
  "Goldman Sachs",
  "JPMorgan Chase",
  "Morgan Stanley",
  "Bloomberg",
  "LinkedIn",
  "PayPal",
  "Visa",
  "Mastercard",
  "Stripe",
  "Razorpay",
  "CRED",
  "PhonePe",
  "Swiggy",
  "Zomato",
  "Postman",
  "BrowserStack",
  "Nutanix",
  "VMware",
  "Workday",
  "SAP",
  "AMD",
  "Intel",
  "Broadcom",
  "Arm",
  "Tower Research Capital",
  "DE Shaw",
  "Rubrik",
  "Databricks",
  "Snowflake",
  "Cloudflare",
  "MongoDB",
];

const normalizeName = (name) => name.trim().toLowerCase();

const TargetCompanies = () => {
  const [selectedCompanies, setSelectedCompanies] = useState([]);
  const [search, setSearch] = useState("");
  const [customCompany, setCustomCompany] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadPreferences = async () => {
    try {
      setLoading(true);
      setError("");
      setNotice("");

      const data = await getTargetCompanies();

      setSelectedCompanies(
        Array.isArray(data.targetCompanies)
          ? data.targetCompanies
          : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Couldn't load your company preferences. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getTargetCompanies();

        if (!cancelled) {
          setSelectedCompanies(
            Array.isArray(data.targetCompanies)
              ? data.targetCompanies
              : []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Couldn't load your company preferences. Please try again."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedSet = useMemo(
    () => new Set(selectedCompanies.map(normalizeName)),
    [selectedCompanies]
  );

  const filteredCompanies = useMemo(() => {
    const query = search.trim().toLowerCase();

    return POPULAR_COMPANIES
      .filter(
        (company, index, list) =>
          list.findIndex(
            (item) => normalizeName(item) === normalizeName(company)
          ) === index
      )
      .filter((company) =>
        query ? company.toLowerCase().includes(query) : true
      )
      .sort((a, b) => {
        const aSelected = selectedSet.has(normalizeName(a));
        const bSelected = selectedSet.has(normalizeName(b));

        if (aSelected !== bSelected) {
          return aSelected ? -1 : 1;
        }

        return a.localeCompare(b);
      });
  }, [search, selectedSet]);

  const addCompany = (companyName) => {
    const company = companyName.trim();

    if (!company) return;

    setError("");
    setNotice("");

    if (company.length > 100) {
      setError("Company names cannot exceed 100 characters.");
      return;
    }

    if (selectedSet.has(normalizeName(company))) {
      setError("This company is already selected.");
      return;
    }

    if (selectedCompanies.length >= MAX_COMPANIES) {
      setError(`You can select up to ${MAX_COMPANIES} companies.`);
      return;
    }

    setSelectedCompanies((current) => [...current, company]);
    setCustomCompany("");
    setSearch("");
  };

  const removeCompany = (companyName) => {
    setError("");
    setNotice("");

    setSelectedCompanies((current) =>
      current.filter(
        (company) =>
          normalizeName(company) !== normalizeName(companyName)
      )
    );
  };

  const toggleCompany = (companyName) => {
    if (selectedSet.has(normalizeName(companyName))) {
      removeCompany(companyName);
    } else {
      addCompany(companyName);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const data = await updateTargetCompanies(selectedCompanies);

      setSelectedCompanies(
        Array.isArray(data.targetCompanies)
          ? data.targetCompanies
          : selectedCompanies
      );

      setNotice(
        data.message || "Your company preferences have been saved."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Couldn't save your preferences. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-white/50">
        <LoaderCircle
          className="animate-spin text-[#c6f432]"
          size={22}
        />
        <span className="text-sm">Loading your preferences...</span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-12 pb-12">

      {/* Page introduction */}
      <section className="border-b border-white/10 pb-9">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#c6f432]">
              <Building2 size={15} />
              Preparation strategy
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Target companies<span className="text-[#c6f432]">.</span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-white/45 sm:text-base">
              Choose where you want to go next. Laddr Brain uses
              your company preferences to prioritize relevant
              interview questions and preparation recommendations.
            </p>
          </div>

          <div className="min-w-[140px] border-l border-white/15 pl-5">
            <p className="text-4xl font-semibold tabular-nums text-white">
              {String(selectedCompanies.length).padStart(2, "0")}
              <span className="text-white/25">
                /{MAX_COMPANIES}
              </span>
            </p>
            <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
              Companies selected
            </p>
          </div>
        </div>
      </section>

      {/* Selected companies */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c6f432]">
              Your shortlist
            </p>
            <h2 className="mt-2 text-xl font-semibold text-white">
              Companies you're preparing for
            </h2>
          </div>

          <span className="text-xs text-white/35">
            Changes are saved when you select Save preferences.
          </span>
        </div>

        {selectedCompanies.length > 0 ? (
          <div className="mt-6 flex flex-wrap gap-2">
            {selectedCompanies.map((company) => (
              <span
                key={normalizeName(company)}
                className="inline-flex items-center gap-3 border border-[#c6f432]/25 bg-[#c6f432]/[0.06] py-2 pl-4 pr-2 text-sm text-white/85"
              >
                {company}

                <button
                  type="button"
                  onClick={() => removeCompany(company)}
                  aria-label={`Remove ${company}`}
                  className="rounded-sm p-1 text-white/40 transition hover:bg-white/10 hover:text-[#c6f432] focus-visible:outline-[#c6f432]"
                >
                  <X size={14} />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <div className="mt-6 border-y border-dashed border-white/15 py-9 text-center">
            <Building2
              size={25}
              className="mx-auto text-white/25"
            />
            <p className="mt-3 text-sm font-medium text-white/70">
              Your shortlist is empty.
            </p>
            <p className="mt-1 text-xs text-white/35">
              Select companies below to personalize your preparation.
            </p>
          </div>
        )}
      </section>

      {/* Search and custom company */}
      <section className="border-y border-white/10 py-7">
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <label
              htmlFor="company-search"
              className="mb-3 block text-xs font-semibold uppercase tracking-[0.16em] text-white/45"
            >
              Find a company
            </label>

            <div className="flex items-center gap-3 border-b border-white/20 pb-3 transition-colors focus-within:border-[#c6f432]">
              <Search size={18} className="shrink-0 text-white/35" />
              <input
                id="company-search"
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search Google, Amazon, NVIDIA..."
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/25"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="text-white/35 hover:text-white"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <form
            className="flex gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              addCompany(customCompany);
            }}
          >
            <div>
              <label
                htmlFor="custom-company"
                className="mb-3 block text-xs font-semibold uppercase tracking-[0.16em] text-white/45"
              >
                Add another
              </label>
              <input
                id="custom-company"
                type="text"
                value={customCompany}
                onChange={(event) => setCustomCompany(event.target.value)}
                maxLength={100}
                placeholder="Company name"
                className="w-full min-w-0 border-b border-white/20 bg-transparent pb-3 text-sm text-white outline-none placeholder:text-white/25 transition-colors focus:border-[#c6f432] sm:w-48"
              />
            </div>

            <button
              type="submit"
              disabled={!customCompany.trim()}
              className="mb-0 inline-flex items-center gap-2 self-end pb-3 text-sm font-semibold text-[#c6f432] transition hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Plus size={17} />
              Add
            </button>
          </form>
        </div>
      </section>

      {/* Company catalogue */}
      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c6f432]">
              Explore
            </p>
            <h2 className="mt-2 text-xl font-semibold text-white">
              Company directory
            </h2>
          </div>

          <p className="text-xs text-white/35">
            {filteredCompanies.length} companies
          </p>
        </div>

        {filteredCompanies.length > 0 ? (
          <div className="divide-y divide-white/[0.07] border-y border-white/10">
            {filteredCompanies.map((company) => {
              const selected = selectedSet.has(
                normalizeName(company)
              );

              return (
                <button
                  type="button"
                  key={company}
                  onClick={() => toggleCompany(company)}
                  aria-pressed={selected}
                  disabled={
                    !selected &&
                    selectedCompanies.length >= MAX_COMPANIES
                  }
                  className="group flex w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:bg-white/[0.025] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <span className="flex items-center gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-white/10 text-xs font-semibold text-white/40 transition-colors group-hover:border-[#c6f432]/50 group-hover:text-[#c6f432]">
                      {company.charAt(0).toUpperCase()}
                    </span>

                    <span
                      className={`text-sm font-medium transition-colors ${
                        selected
                          ? "text-[#c6f432]"
                          : "text-white/75 group-hover:text-white"
                      }`}
                    >
                      {company}
                    </span>
                  </span>

                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center border transition-colors ${
                      selected
                        ? "border-[#c6f432] bg-[#c6f432] text-[#0b0b0c]"
                        : "border-white/20 text-transparent group-hover:border-[#c6f432]/60"
                    }`}
                  >
                    {selected ? (
                      <Check size={14} strokeWidth={2.5} />
                    ) : (
                      <Plus size={13} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="border-y border-white/10 py-12 text-center">
            <Search
              size={24}
              className="mx-auto text-white/25"
            />
            <p className="mt-3 text-sm font-medium text-white/70">
              No matching companies found.
            </p>
            <p className="mt-1 text-xs text-white/35">
              Try another search or add the company manually above.
            </p>
          </div>
        )}
      </section>

      {/* Feedback */}
      {(error || notice) && (
        <div
          role={error ? "alert" : "status"}
          className={`border-l-2 px-4 py-3 text-sm ${
            error
              ? "border-red-400 bg-red-400/[0.06] text-red-300"
              : "border-[#c6f432] bg-[#c6f432]/[0.06] text-[#c6f432]"
          }`}
        >
          {error || notice}
        </div>
      )}

      {/* Save preferences */}
      <section className="flex flex-col justify-between gap-5 border-t border-white/10 pt-7 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-white">
            Your preparation. Your direction.
          </p>
          <p className="mt-1 text-xs text-white/40">
            Save your shortlist to update Laddr Brain recommendations.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#c6f432] px-6 py-3 text-sm font-semibold text-[#0b0b0c] transition hover:bg-[#d4ff4a] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <Save size={17} />
          )}

          {saving ? "Saving..." : "Save preferences"}
          {!saving && <ArrowUpRight size={16} />}
        </button>
      </section>
    </div>
  );
};

export default TargetCompanies;
