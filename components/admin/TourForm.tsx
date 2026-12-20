"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { createTour, updateTour } from "@/app/actions/tours"
import { uploadToCloudinary } from "@/app/actions/upload"
import { ArrowLeft, Save, Image as ImageIcon, Loader2, MapPin, Compass, Tag, Clock, Users, DollarSign, Text, CheckSquare, Eye, Briefcase, X, Images, Plus, Trash2, List, Car, CalendarDays, Percent, MessageCircle, Zap } from "lucide-react"
import Link from "next/link"
import { DayPicker } from "react-day-picker"
import { format, parse } from "date-fns"
import "react-day-picker/dist/style.css"
import CreatableSelect from "react-select/creatable"
import { ImageCropperModal } from "./ImageCropperModal"
import imageCompression from 'browser-image-compression'
import { locationSelectOptions } from "@/lib/locations"
import { hostOffers } from "@/lib/host-services"
import { composeEventDuration, isTicketedEvent, parseEventDateIso, parseEventTime } from "@/lib/events"

const TOTAL_STEPS = 5;

export default function TourForm({ categories, initialData, cancellationTiers = [], existingLocations = [], lockCategory }: { categories: any[], initialData?: any, cancellationTiers?: any[], existingLocations?: string[], lockCategory?: string }) {
  const router = useRouter()
  const isEditing = !!initialData

  const [step, setStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [previewImage, setPreviewImage] = useState(initialData?.cover_image_url || "")
  const [galleryImages, setGalleryImages] = useState<string[]>(initialData?.gallery_urls || [])

  // Commission & Category State
  const [categoryType, setCategoryType] = useState<string>(lockCategory || initialData?.category_type || "tour")
  const isPlace = categoryType === "place"
  const isEvent = categoryType === "event"
  const [placeDuration, setPlaceDuration] = useState(initialData?.duration || "Visit anytime")
  const [eventDate, setEventDate] = useState(parseEventDateIso(initialData?.duration) || "")
  const [eventTime, setEventTime] = useState(parseEventTime(initialData?.duration) || "19:00")
  const [eventTicketed, setEventTicketed] = useState(
    isTicketedEvent(initialData?.duration, initialData?.booking_type, initialData?.event_ticketed)
  )
  const [commissionRate, setCommissionRate] = useState<string>(initialData?.commission_rate?.toString() || "15")
  const [isCustomCommission, setIsCustomCommission] = useState<boolean>(initialData?.is_custom_commission || false)
  const [globalSettings, setGlobalSettings] = useState<Record<string, number>>({})
  const [hosts, setHosts] = useState<any[]>([])
  const [hostId, setHostId] = useState<string>(initialData?.host_id || "00000000-0000-0000-0000-000000000000")

  useEffect(() => {
    import("@/app/actions/finances").then(({ getCommissionSettings }) => {
      getCommissionSettings().then((settings) => {
        const rates: Record<string, number> = {}
        settings.forEach((s: any) => {
          rates[s.category_name] = s.default_rate
        })
        setGlobalSettings(rates)

        // If creating a new tour and no custom rate set yet, use the global default for 'tour'
        if (!initialData && rates["tour"]) {
          setCommissionRate(rates["tour"].toString())
        }
      })
    })

    import("@/app/actions/hosts").then(({ getHosts }) => {
      getHosts().then((fetchedHosts) => {
        setHosts(fetchedHosts)
      })
    })
  }, [initialData])

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newCategory = e.target.value
    setCategoryType(newCategory)

    // Auto-fill commission rate if it's not custom
    if (!isCustomCommission && globalSettings[newCategory]) {
      setCommissionRate(globalSettings[newCategory].toString())
    }
  }

  const handleCommissionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCommissionRate(e.target.value)
    setIsCustomCommission(true) // Mark as custom if user edits it
  }

  const resetToGlobalDefault = () => {
    if (globalSettings[categoryType]) {
      setCommissionRate(globalSettings[categoryType].toString())
      setIsCustomCommission(false)
    }
  }

  const [blackoutDates, setBlackoutDates] = useState<Date[]>(
    initialData?.blackout_dates
      ? initialData.blackout_dates.map((d: string) => parse(d, 'yyyy-MM-dd', new Date()))
      : []
  )

  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [isUploadingGallery, setIsUploadingGallery] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const [isGalleryDragOver, setIsGalleryDragOver] = useState(false)
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null)
  const [useOriginalForCard, setUseOriginalForCard] = useState(true)
  const [originalCoverFile, setOriginalCoverFile] = useState<File | null>(null)
  const [cardImage, setCardImage] = useState<string>(initialData?.card_image_url || "")
  const [useDarkTextDesktop, setUseDarkTextDesktop] = useState<boolean>(initialData?.use_dark_text_desktop || false)
  const [useDarkTextMobile, setUseDarkTextMobile] = useState<boolean>(initialData?.use_dark_text_mobile || false)

  // Selected Categories State
  const [selectedCategories, setSelectedCategories] = useState<any[]>(() => {
    if (initialData?.categories) {
      return initialData.categories.map((c: any) => ({ label: c.name, value: c.name }))
    }
    return []
  })

  // Tiered Pricing State (array of {guests, price} for easy rendering)
  const [tiers, setTiers] = useState<{ guests: string, price: string }[]>(() => {
    if (initialData?.pricing_tiers) {
      return Object.entries(initialData.pricing_tiers).map(([guests, price]) => ({
        guests,
        price: String(price)
      }))
    }
    return []
  })

  const addTier = () => setTiers([...tiers, { guests: "", price: "" }])
  const removeTier = (index: number) => setTiers(tiers.filter((_, i) => i !== index))
  const updateTier = (index: number, field: 'guests' | 'price', value: string) => {
    const newTiers = [...tiers]
    newTiers[index][field] = value
    setTiers(newTiers)
  }

  // Tour Options State (array of {title, price_modifier})
  const [options, setOptions] = useState<{ title: string, price_modifier: string }[]>(() => {
    if (initialData?.tour_options && Array.isArray(initialData.tour_options)) {
      return initialData.tour_options.map((opt: any) => ({
        title: opt.title || "",
        price_modifier: String(opt.price_modifier || 0)
      }))
    }
    return []
  })

  const addOption = () => setOptions([...options, { title: "", price_modifier: "0" }])
  const removeOption = (index: number) => setOptions(options.filter((_, i) => i !== index))
  const updateOption = (index: number, field: 'title' | 'price_modifier', value: string) => {
    const newOptions = [...options]
    newOptions[index][field] = value
    setOptions(newOptions)
  }

  const [inclusionRows, setInclusionRows] = useState<{ text: string; icon_url: string }[]>(() => {
    const texts: string[] = Array.isArray(initialData?.inclusions) ? initialData.inclusions : []
    const icons: string[] = Array.isArray(initialData?.inclusion_icons) ? initialData.inclusion_icons : []
    if (!texts.length) return [{ text: "", icon_url: "" }]
    return texts.map((text, i) => ({ text: String(text || ""), icon_url: String(icons[i] || "") }))
  })
  const [uploadingInclusionIndex, setUploadingInclusionIndex] = useState<number | null>(null)

  const addInclusion = () => setInclusionRows((rows) => [...rows, { text: "", icon_url: "" }])
  const removeInclusion = (index: number) => {
    setInclusionRows((rows) => (rows.length === 1 ? [{ text: "", icon_url: "" }] : rows.filter((_, i) => i !== index)))
  }
  const updateInclusionText = (index: number, text: string) => {
    setInclusionRows((rows) => rows.map((row, i) => (i === index ? { ...row, text } : row)))
  }
  const updateInclusionIcon = (index: number, icon_url: string) => {
    setInclusionRows((rows) => rows.map((row, i) => (i === index ? { ...row, icon_url } : row)))
  }

  async function handleInclusionIconUpload(index: number, file?: File) {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      alert("File size exceeds 5MB limit")
      return
    }
    setUploadingInclusionIndex(index)
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 1,
        maxWidthOrHeight: 800,
        initialQuality: 0.9,
        useWebWorker: true,
      })
      const data = new FormData()
      data.append("file", compressed)
      const result = await uploadToCloudinary(data)
      if (!result.success || !result.secure_url) throw new Error(result.error || "Failed to upload icon")
      updateInclusionIcon(index, result.secure_url)
    } catch (err: any) {
      alert(err.message || "Failed to upload icon")
    }
    setUploadingInclusionIndex(null)
  }

  // FAQs State (array of {question, answer})
  const [faqs, setFaqs] = useState<{ question: string, answer: string }[]>(() => {
    if (initialData?.faqs && Array.isArray(initialData.faqs)) {
      return initialData.faqs.map((faq: any) => ({
        question: faq.question || "",
        answer: faq.answer || ""
      }))
    }
    return []
  })

  const addFaq = () => setFaqs([...faqs, { question: "", answer: "" }])
  const removeFaq = (index: number) => setFaqs(faqs.filter((_, i) => i !== index))
  const updateFaq = (index: number, field: 'question' | 'answer', value: string) => {
    const newFaqs = [...faqs]
    newFaqs[index][field] = value
    setFaqs(newFaqs)
  }

  const nextStep = () => {
    setError(null)
    const currentStepElement = document.getElementById(`step-${step}`);
    if (currentStepElement) {
      const inputs = currentStepElement.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea');
      for (const input of Array.from(inputs)) {
        if (!input.checkValidity()) {
          input.reportValidity();
          return; // Stop if invalid
        }
      }
    }
    if (step === 3 && !isPlace && !inclusionRows.some((row) => row.text.trim())) {
      setError("Add at least one inclusion")
      return
    }
    setStep((s) => {
      if (isPlace && s === 1) return 3
      return Math.min(s + 1, TOTAL_STEPS)
    })
  }
  const prevStep = () => setStep((s) => {
    if (isPlace && s === 3) return 1
    return Math.max(s - 1, 1)
  })

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    const formData = new FormData(e.currentTarget)

    // Remove the default react-select hidden input
    formData.delete("category_ids")
    // Manually append each selected category
    selectedCategories.forEach(cat => {
      formData.append("category_ids", cat.value)
    })

    let result;
    if (isEditing) {
      result = await updateTour(initialData.id, formData)
    } else {
      result = await createTour(formData)
    }

    if (result.success) {
      alert(
        isPlace
          ? (isEditing ? "Place updated." : "Place published.")
          : isEvent
          ? (isEditing ? "Event updated." : "Event published.")
          : (isEditing ? "Tour updated successfully!" : "Tour published successfully to IslandFull!")
      )
      router.push(isPlace ? "/admin/places" : isEvent ? "/admin/events" : "/admin/tours")
    } else {
      setError(result.error || (isEditing ? "Failed to update tour" : "Failed to create tour"))
      setIsSubmitting(false)
    }
  }

  async function handleImageUpload(file: File) {
    if (!file) return;

    // Optional client-side check for 5MB limit
    if (file.size > 5 * 1024 * 1024) {
      alert("File size exceeds 5MB limit");
      return;
    }

    setOriginalCoverFile(file);

    if (file.type.startsWith('video/')) {
      // Direct upload for video files
      await uploadCroppedImage(file)
    } else {
      // Use FileReader to get base64 string for cropper
      const reader = new FileReader()
      reader.onload = () => {
        setCropImageSrc(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  async function uploadCroppedImage(file: File | Blob) {
    setIsUploadingImage(true);
    setError(null);

    try {
      const compressionOptions = {
        maxSizeMB: 3,
        maxWidthOrHeight: 2500,
        initialQuality: 0.95,
        useWebWorker: true,
      };

      if (useOriginalForCard && originalCoverFile) {
        // Upload the original uncropped file for the card
        const compressedOriginal = await imageCompression(originalCoverFile as File, compressionOptions);
        const originalData = new FormData();
        originalData.append("file", compressedOriginal);
        const originalResult = await uploadToCloudinary(originalData);
        if (originalResult.success && originalResult.secure_url) {
          setCardImage(originalResult.secure_url);
        } else {
          throw new Error("Failed to upload uncropped card image");
        }
      }

      // Upload the cropped file for the banner
      const compressedFile = await imageCompression(file as File, compressionOptions);
      const formData = new FormData();
      formData.append("file", compressedFile);
      const result = await uploadToCloudinary(formData);

      if (result.success && result.secure_url) {
        setPreviewImage(result.secure_url);
        if (!useOriginalForCard || !originalCoverFile) {
          setCardImage(result.secure_url);
        }
        setCropImageSrc(null); // Close modal on success
      } else {
        throw new Error(result.error || "Failed to upload cropped cover image");
      }
    } catch (err: any) {
      alert(err.message || "Failed to upload image");
    }

    setIsUploadingImage(false);
  }

  async function handleGalleryUpload(files: FileList) {
    if (!files || files.length === 0) return;

    // Check limit
    if (galleryImages.length + files.length > 8) {
      alert("You can only upload a maximum of 8 gallery images.");
      return;
    }

    setIsUploadingGallery(true);
    setError(null);

    const uploadPromises = Array.from(files).map(async (file) => {
      const compressionOptions = {
        maxSizeMB: 3,
        maxWidthOrHeight: 2500,
        initialQuality: 0.95,
        useWebWorker: true,
      };
      const compressedFile = await imageCompression(file, compressionOptions);
      const formData = new FormData();
      formData.append("file", compressedFile);
      const result = await uploadToCloudinary(formData);
      if (!result.success || !result.secure_url) {
        throw new Error(result.error || `Failed to upload ${file.name}`);
      }
      return result.secure_url;
    });

    try {
      const urls = await Promise.all(uploadPromises);
      setGalleryImages((prev) => [...prev, ...urls]);
    } catch (err: any) {
      alert(err.message || "Failed to upload some images");
    }

    setIsUploadingGallery(false);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleImageUpload(e.dataTransfer.files[0]);
    }
  }

  function handleGalleryDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsGalleryDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleGalleryUpload(e.dataTransfer.files);
    }
  }

  const removeGalleryImage = (indexToRemove: number) => {
    setGalleryImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    // Prevent Enter key from submitting the form, unless it's on a textarea or they are on the last step pressing Enter on the submit button itself
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
      e.preventDefault();
      if (step < TOTAL_STEPS) {
        nextStep();
      }
    }
  }

  const uiTotal = isPlace ? 4 : TOTAL_STEPS
  const uiStep = isPlace ? (step === 1 ? 1 : step === 3 ? 2 : step === 4 ? 3 : 4) : step

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header & Progress Indicator */}
      <div className="flex items-center gap-4 mb-8">
        <Link
          href={isPlace ? "/admin/places" : isEvent ? "/admin/events" : "/admin/tours"}
          className="p-3 bg-white border border-zinc-200 rounded-2xl hover:bg-zinc-50 hover:border-zinc-300 transition-all shadow-sm group"
        >
          <ArrowLeft className="w-5 h-5 text-zinc-500 group-hover:text-zinc-900 transition-colors" />
        </Link>
        <div className="flex-1">
          <div className="flex justify-between items-end mb-2">
            <h1 className="text-2xl font-black text-zinc-900 tracking-tight">
              {isPlace
                ? (isEditing ? "Edit Place" : "Add a Must see place")
                : isEvent
                ? (isEditing ? "Edit Event" : "Add a one-day event")
                : (isEditing ? "Edit Tour" : "Create New Tour")}
            </h1>
            <span className="text-sm font-bold text-zinc-400 tracking-wider uppercase">Step {uiStep} of {uiTotal}</span>
          </div>
          <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-rose-500 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${(uiStep / uiTotal) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <form onKeyDown={handleKeyDown} onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-xl shadow-zinc-200/40 border border-zinc-100 p-8 sm:p-12 min-h-[500px] flex flex-col relative overflow-hidden">
        {isPlace && (
          <>
            <input type="hidden" name="category_type" value="place" />
            <input type="hidden" name="commission_rate" value="0" />
            <input type="hidden" name="is_custom_commission" value="false" />
            <input type="hidden" name="booking_type" value="single_day" />
            <input type="hidden" name="price_usd" value="0" />
            <input type="hidden" name="min_guests" value="1" />
            <input type="hidden" name="max_capacity" value="99" />
            <input type="hidden" name="min_notice_days" value="0" />
            <input type="hidden" name="pricing_model" value="flat_rate" />
            <input type="hidden" name="duration" value={placeDuration} />
          </>
        )}
        {isEvent && (
          <>
            {lockCategory === "event" ? <input type="hidden" name="category_type" value="event" /> : null}
            <input type="hidden" name="duration" value={composeEventDuration(eventDate, eventTime, eventTicketed)} />
            <input type="hidden" name="booking_type" value="single_day" />
            <input type="hidden" name="event_ticketed" value={eventTicketed ? "true" : "false"} />
            {!eventTicketed ? (
              <>
                <input type="hidden" name="price_usd" value="0" />
                <input type="hidden" name="min_guests" value="1" />
                <input type="hidden" name="max_capacity" value="99" />
                <input type="hidden" name="pricing_model" value="flat_rate" />
              </>
            ) : null}
          </>
        )}
        {error && (
          <div className="mb-8 bg-red-50 text-red-600 p-5 rounded-2xl border border-red-100 font-semibold flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            {error}
          </div>
        )}

        <div className="flex-1">
          {/* STEP 1: BASICS */}
          <div id="step-1" className={step === 1 ? "block animate-in fade-in slide-in-from-right-4 duration-500" : "hidden"}>
            <div className="mb-8">
              <h2 className="text-xl font-bold text-zinc-900">The Basics</h2>
              <p className="text-zinc-500 text-sm mt-1">Start with the core identity of the experience.</p>
            </div>

            <div className="space-y-8">
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                  <Compass className="w-4 h-4 text-rose-500" />
                  Activity Title
                </label>
                <input
                  name="title"
                  type="text"
                  defaultValue={initialData?.title}
                      placeholder={isPlace ? "e.g. Hummanaya Blowhole" : isEvent ? "e.g. Unawatuna Full Moon Beach Party" : "e.g. Secret Sunset Surf Lesson"}
                  className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900 placeholder:text-zinc-300"
                  required
                />
              </div>

              {isEvent && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                        <CalendarDays className="w-4 h-4 text-rose-500" />
                        Event date
                      </label>
                      <input
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900"
                        required
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                        <Clock className="w-4 h-4 text-rose-500" />
                        Start time
                      </label>
                      <input
                        type="time"
                        value={eventTime}
                        onChange={(e) => setEventTime(e.target.value)}
                        className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEventTicketed((v) => !v)}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition ${
                      eventTicketed ? "border-rose-200 bg-rose-50" : "border-zinc-100 bg-zinc-50"
                    }`}
                  >
                    <span className="block font-bold text-zinc-900">
                      {eventTicketed ? "Tickets / booking" : "Details only — no calendar"}
                    </span>
                    <span className="block text-sm text-zinc-600 mt-1">
                      {eventTicketed
                        ? "Guests pick guest count and reserve this one night. Date is locked."
                        : "Show the night, time, and story. WhatsApp for questions — no Reserve button."}
                    </span>
                  </button>
                </div>
              )}

              {isPlace && (
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <Clock className="w-4 h-4 text-rose-500" />
                    Time needed
                  </label>
                  <input
                    type="text"
                    value={placeDuration}
                    onChange={(e) => setPlaceDuration(e.target.value)}
                    placeholder="e.g. 45 minutes, Half day"
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900 placeholder:text-zinc-300"
                    required
                  />
                </div>
              )}

              {!isPlace && (
              <div className="space-y-3">
                <label className="flex items-center gap-3 p-4 border-2 border-rose-100 bg-rose-50 rounded-2xl cursor-pointer hover:bg-rose-100/50 transition-colors">
                  <input
                    type="checkbox"
                    name="is_featured"
                    defaultChecked={initialData?.is_featured || false}
                    className="w-5 h-5 text-rose-500 rounded focus:ring-rose-500 cursor-pointer"
                  />
                  <div>
                    <span className="block font-bold text-zinc-900">Feature this Activity (Pin to top of homepage)</span>
                    <span className="block text-sm text-zinc-600 font-medium">Prioritizes this activity for maximum visibility.</span>
                  </div>
                </label>
              </div>
              )}

              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                  <Briefcase className="w-4 h-4 text-rose-500" />
                  Hosted By (Provider)
                </label>
                <select
                  name="host_id"
                  value={hostId}
                  onChange={(e) => setHostId(e.target.value)}
                  className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900 bg-white"
                  required
                >
                  <option value="" disabled>Select a host...</option>
                  {hosts
                    .filter((host) =>
                      hostOffers(host, categoryType === "transport" ? "transport" : "tour") || host.id === hostId
                    )
                    .map((host) => (
                    <option key={host.id} value={host.id}>{host.name}</option>
                  ))}
                </select>
              </div>

              {!isPlace && (
              <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                {lockCategory !== "event" ? (
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <List className="w-4 h-4 text-rose-500" />
                    MAIN VERTICAL
                  </label>
                  <select
                    name="category_type"
                    value={categoryType}
                    onChange={handleCategoryChange}
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900 bg-white"
                    required
                  >
                    <option value="tour">Tour</option>
                    <option value="event">Event</option>
                    <option value="transport">Transport</option>
                  </select>
                </div>
                ) : (
                  <div className="space-y-3">
                    <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                      <List className="w-4 h-4 text-rose-500" />
                      Vertical
                    </label>
                    <div className="h-14 px-5 rounded-2xl border-2 border-zinc-100 bg-zinc-50 flex items-center font-medium text-lg text-zinc-700">
                      Event · one day only
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <Percent className="w-4 h-4 text-rose-500" />
                    Commission Rate (%)
                  </label>
                  <div className="relative">
                    <input
                      name="commission_rate"
                      type="number"
                      step="0.01"
                      value={commissionRate}
                      onChange={handleCommissionChange}
                      className="w-full h-14 pl-5 pr-24 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900"
                      required
                    />
                    <input type="hidden" name="is_custom_commission" value={isCustomCommission.toString()} />
                    {isCustomCommission && (
                      <button
                        type="button"
                        onClick={resetToGlobalDefault}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg transition-colors"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {!isEvent && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <List className="w-4 h-4 text-rose-500" />
                    Booking Type
                  </label>
                  <select
                    name="booking_type"
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900 bg-white"
                    defaultValue={initialData?.booking_type || "single_day"}
                    required
                  >
                    <option value="single_day">Single Day (Activity)</option>
                    <option value="multi_day">Multi-Day (Rental)</option>
                    <option value="point_to_point">Point-to-Point (Transfer)</option>
                  </select>
                </div>

              </div>
              )}
              </>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <MapPin className="w-4 h-4 text-rose-500" />
                    Location
                  </label>
                  <CreatableSelect
                    instanceId="tour-location-select"
                    name="location"
                    placeholder="e.g. Ella or Tissamaharama"
                    options={locationSelectOptions(existingLocations)}
                    defaultValue={initialData?.location ? { label: initialData.location, value: initialData.location } : null}
                    isClearable
                    className="react-select-container font-medium text-lg text-zinc-900"
                    classNamePrefix="react-select"
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        minHeight: '3.5rem',
                        borderRadius: '1rem',
                        border: state.isFocused ? '2px solid #f43f5e' : '2px solid #f4f4f5',
                        boxShadow: state.isFocused ? '0 0 0 4px rgba(244, 63, 94, 0.1)' : 'none',
                        '&:hover': {
                          border: state.isFocused ? '2px solid #f43f5e' : '2px solid #f4f4f5',
                        },
                        padding: '0 8px'
                      }),
                      valueContainer: (base) => ({
                        ...base,
                        padding: '0 8px',
                      }),
                      input: (base) => ({
                        ...base,
                        margin: 0,
                        padding: 0,
                      }),
                    }}
                  />
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <Tag className="w-4 h-4 text-rose-500" />
                    SUB-CATEGORY (TAG)
                  </label>
                  <CreatableSelect
                    isMulti
                    instanceId="tour-category-select"
                    name="category_ids"
                    placeholder="Select or type a new tag..."
                    options={categories.filter(c => !c.category_type || c.category_type === categoryType).map(c => ({ label: c.name, value: c.name }))}
                    value={selectedCategories}
                    onChange={(newValue) => setSelectedCategories(newValue as any[])}
                    className="react-select-container font-medium text-lg text-zinc-900"
                    classNamePrefix="react-select"
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        minHeight: '3.5rem',
                        borderRadius: '1rem',
                        border: state.isFocused ? '2px solid #f43f5e' : '2px solid #f4f4f5',
                        boxShadow: state.isFocused ? '0 0 0 4px rgba(244, 63, 94, 0.1)' : 'none',
                        '&:hover': {
                          border: state.isFocused ? '2px solid #f43f5e' : '2px solid #f4f4f5',
                        },
                        padding: '0 8px'
                      }),
                      valueContainer: (base) => ({
                        ...base,
                        padding: '0 8px',
                      }),
                      input: (base) => ({
                        ...base,
                        margin: 0,
                        padding: 0,
                      }),
                    }}
                  />
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <MapPin className="w-4 h-4 text-rose-500" />
                    Rough Latitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    name="approx_lat"
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900 bg-white placeholder:text-zinc-300"
                    placeholder="e.g. 6.0123"
                    defaultValue={initialData?.approx_lat || ""}
                  />
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <MapPin className="w-4 h-4 text-rose-500" />
                    Rough Longitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    name="approx_lng"
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900 bg-white placeholder:text-zinc-300"
                    placeholder="e.g. 80.2451"
                    defaultValue={initialData?.approx_lng || ""}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                  <MapPin className="w-4 h-4 text-rose-500" />
                  Secret Meeting Instructions - Only shown after payment
                </label>
                <textarea
                  name="private_meeting_instructions"
                  rows={3}
                  className="w-full p-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900 bg-white placeholder:text-zinc-300 resize-none"
                  placeholder="e.g. Meet Guide Sam at the red gate near the southern entrance..."
                  defaultValue={initialData?.private_meeting_instructions || ""}
                />
              </div>
            </div>
          </div>

          {/* STEP 2: LOGISTICS */}
          {!isPlace && (
          <div id="step-2" className={step === 2 ? "block animate-in fade-in slide-in-from-right-4 duration-500" : "hidden"}>
            <div className="mb-8">
              <h2 className="text-xl font-bold text-zinc-900">Logistics & Pricing</h2>
              <p className="text-zinc-500 text-sm mt-1">Define the limits and the cost of the experience.</p>
            </div>

            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-8">
                {!isEvent && (
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <Clock className="w-4 h-4 text-rose-500" />
                    Duration
                  </label>
                  <input
                    name="duration"
                    type="text"
                    defaultValue={initialData?.duration}
                    placeholder="e.g. 2 Hours, Half Day"
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900 placeholder:text-zinc-300"
                    required
                  />
                </div>
                )}

                {isEvent && !eventTicketed && (
                  <p className="sm:col-span-4 text-sm text-zinc-500 bg-zinc-50 border border-zinc-100 rounded-2xl p-4">
                    Details-only nights skip tickets and the booking calendar. Guests WhatsApp you from the event page.
                  </p>
                )}

                {(!isEvent || eventTicketed) && (
                <>
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <Users className="w-4 h-4 text-rose-500" />
                    Min Guests
                  </label>
                  <input
                    name="min_guests"
                    type="number"
                    min="1"
                    defaultValue={initialData?.min_guests || 1}
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900 placeholder:text-zinc-300"
                    required
                  />
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <Users className="w-4 h-4 text-rose-500" />
                    Max Guests
                  </label>
                  <input
                    name="max_capacity"
                    type="number"
                    min="1"
                    defaultValue={initialData?.max_capacity || 10}
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-lg text-zinc-900 placeholder:text-zinc-300"
                    required
                  />
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <CalendarDays className="w-4 h-4 text-rose-500" />
                    Lead Time
                  </label>
                  <select
                    name="min_notice_days"
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-bold text-lg text-zinc-900 bg-white"
                    defaultValue={initialData?.min_notice_days !== undefined ? initialData.min_notice_days : 1}
                  >
                    <option value="0">Same Day (0 hours)</option>
                    <option value="1">1 Day (24 hours)</option>
                    <option value="2">2 Days (48 hours)</option>
                    <option value="3">3 Days (72 hours)</option>
                    <option value="7">1 Week</option>
                  </select>
                </div>
                </>
                )}
              </div>

              {(!isEvent || eventTicketed) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <DollarSign className="w-4 h-4 text-rose-500" />
                    Price (USD)
                  </label>
                  <div className="relative group">
                    <span className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-rose-500 font-bold text-lg transition-colors">$</span>
                    <input
                      name="price_usd"
                      type="number"
                      step="0.01"
                      defaultValue={initialData?.price_usd}
                      placeholder="35.00"
                      className="w-full h-14 pl-9 pr-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-bold text-xl text-zinc-900 placeholder:text-zinc-300"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <DollarSign className="w-4 h-4 text-rose-500" />
                    Price Suffix
                  </label>
                  <input
                    name="price_suffix"
                    type="text"
                    defaultValue={initialData?.price_suffix}
                    placeholder="/ person"
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-bold text-lg text-zinc-900 placeholder:text-zinc-300 bg-white"
                  />
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <Users className="w-4 h-4 text-rose-500" />
                    Pricing Model
                  </label>
                  <select
                    name="pricing_model"
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-bold text-lg text-zinc-900 bg-white"
                    defaultValue={initialData?.pricing_model || "per_person"}
                  >
                    <option value="per_person">Per Person</option>
                    <option value="per_day">Per Day</option>
                    <option value="flat_rate">Flat Rate (Per Group)</option>
                  </select>
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <DollarSign className="w-4 h-4 text-rose-500" />
                    Payment Strategy
                  </label>
                  <select
                    name="payment_strategy"
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-bold text-lg text-zinc-900 bg-white"
                    defaultValue={initialData?.payment_strategy || "full"}
                  >
                    <option value="full">Pay in Full (Stripe)</option>
                    <option value="deposit_15">15% Deposit (Cash on Arrival)</option>
                    <option value="manual_hold">Card Hold (Zero Charge)</option>
                    <option value="no_card">No Card Needed (Pay Later)</option>
                  </select>
                </div>
              </div>
              )}

              {!isPlace && categoryType !== "event" && (
                <label className="flex items-start gap-3 p-4 rounded-2xl border-2 border-zinc-100 bg-white cursor-pointer">
                  <input
                    type="checkbox"
                    name="allow_offers"
                    defaultChecked={!!initialData?.allow_offers}
                    className="mt-1 h-5 w-5 rounded border-zinc-300 text-rose-500 focus:ring-rose-500"
                  />
                  <span>
                    <span className="block text-sm font-bold text-zinc-900">Enable Make an Offer</span>
                    <span className="block text-sm text-zinc-500 mt-0.5">
                      Guests can bid a price with name and email only. No card, no login required.
                    </span>
                  </span>
                </label>
              )}

              <div className="p-6 rounded-2xl border-2 border-rose-100 bg-rose-50/50 space-y-6">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-rose-500" />
                  <h3 className="text-lg font-bold text-zinc-900">Flash Deal (Optional)</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                      <DollarSign className="w-4 h-4 text-rose-500" />
                      Discounted Price (USD)
                    </label>
                    <div className="relative group">
                      <span className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-rose-500 font-bold text-lg transition-colors">$</span>
                      <input
                        name="discount_price"
                        type="number"
                        step="0.01"
                        defaultValue={initialData?.discount_price || ""}
                        placeholder="29.99"
                        className="w-full h-14 pl-9 pr-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-bold text-xl text-zinc-900 placeholder:text-zinc-300 bg-white"
                      />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                      <CalendarDays className="w-4 h-4 text-rose-500" />
                      Deal Expiration Date
                    </label>
                    <input
                      name="deal_end_date"
                      type="datetime-local"
                      defaultValue={initialData?.deal_end_date ? new Date(initialData.deal_end_date).toISOString().slice(0, 16) : ""}
                      className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-bold text-lg text-zinc-900 bg-white"
                    />
                  </div>
                </div>
              </div>


              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <CheckSquare className="w-4 h-4 text-rose-500" />
                    Cancellation Tier
                  </label>
                  <select
                    name="cancellation_tier"
                    className="w-full h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-bold text-lg text-zinc-900 bg-white"
                    defaultValue={initialData?.cancellation_tier || "MODERATE"}
                  >
                    {cancellationTiers.map((tier) => (
                      <option key={tier.id} value={tier.id}>
                        {tier.name} ({tier.cutoff_hours === 0 ? 'No refunds' : `Full refund ${tier.cutoff_hours}h prior`})
                      </option>
                    ))}
                    {cancellationTiers.length === 0 && (
                      <option value="MODERATE">Moderate (Full refund 7 days prior)</option>
                    )}
                  </select>
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <Car className="w-4 h-4 text-rose-500" />
                    Pickup Options
                  </label>
                  <label className="flex items-center gap-3 p-4 rounded-2xl border-2 border-zinc-100 bg-white cursor-pointer hover:border-rose-500 transition-colors group">
                    <input
                      type="checkbox"
                      name="has_pickup"
                      defaultChecked={initialData?.has_pickup || false}
                      className="w-5 h-5 rounded border-zinc-300 text-rose-500 focus:ring-rose-500 cursor-pointer"
                    />
                    <div>
                      <div className="font-bold text-zinc-900">Provide Hotel Pickup</div>
                      <div className="text-xs font-medium text-zinc-500">Ask the customer for their hotel/location during checkout.</div>
                    </div>
                  </label>
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <Eye className="w-4 h-4 text-rose-500" />
                    Hidden Gem Status
                  </label>
                  <label className="flex items-center gap-3 p-4 rounded-2xl border-2 border-zinc-100 bg-white cursor-pointer hover:border-rose-500 transition-colors group">
                    <input
                      type="checkbox"
                      name="is_hidden_gem"
                      defaultChecked={initialData?.is_hidden_gem || false}
                      className="w-5 h-5 rounded border-zinc-300 text-rose-500 focus:ring-rose-500 cursor-pointer"
                    />
                    <div>
                      <div className="font-bold text-rose-500">Mark as Gem</div>
                      <div className="text-xs font-medium text-zinc-500">Highlight this tour with a special badge.</div>
                    </div>
                  </label>
                </div>

                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <CalendarDays className="w-4 h-4 text-rose-500" />
                    Availability & Blackout Dates
                  </label>
                  <p className="text-xs font-medium text-zinc-500 mb-2">Select dates when this tour is unavailable or fully booked.</p>

                  <div className="p-4 bg-white border border-zinc-200 rounded-2xl w-fit shadow-sm">
                    <DayPicker
                      mode="multiple"
                      selected={blackoutDates}
                      onSelect={(dates) => setBlackoutDates(dates || [])}
                      modifiersClassNames={{
                        selected: 'bg-zinc-900 text-white font-bold hover:bg-zinc-800',
                        today: 'text-rose-500 font-bold'
                      }}
                      styles={{
                        caption: { color: '#18181b', fontWeight: 'bold' },
                        head_cell: { color: '#71717a', fontWeight: 'bold', fontSize: '0.8rem' },
                        cell: { padding: '2px' },
                        day: { borderRadius: '0.5rem', width: '2.5rem', height: '2.5rem' }
                      } as any}
                    />
                  </div>
                  <input type="hidden" name="blackout_dates" value={JSON.stringify((blackoutDates || []).map(d => format(d, 'yyyy-MM-dd')))} />
                </div>
              </div>

              {/* Advanced: Tiered Pricing */}
              <div className="pt-8 border-t border-zinc-100">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-800 tracking-wide uppercase flex items-center gap-2">
                      <Users className="w-4 h-4 text-rose-500" />
                      Advanced: Tiered / Group Pricing
                    </h3>
                    <p className="text-xs text-zinc-500 mt-1">Override the default per-person math with custom total prices for specific group sizes.</p>
                  </div>
                  <button type="button" onClick={addTier} className="text-sm font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 bg-rose-50 px-3 py-1.5 rounded-full transition-colors">
                    <Plus className="w-4 h-4" /> Add Tier
                  </button>
                </div>

                {/* Hidden input to store serialized JSON */}
                <input
                  type="hidden"
                  name="pricing_tiers"
                  value={JSON.stringify(
                    tiers.reduce((acc, tier) => {
                      if (tier.guests && tier.price) {
                        acc[tier.guests] = parseFloat(tier.price);
                      }
                      return acc;
                    }, {} as Record<string, number>)
                  )}
                />

                {tiers.length > 0 ? (
                  <div className="space-y-3">
                    {tiers.map((tier, idx) => (
                      <div key={idx} className="flex gap-4 items-center animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="flex-1">
                          <input
                            type="number"
                            min="1"
                            value={tier.guests}
                            onChange={(e) => updateTier(idx, 'guests', e.target.value)}
                            placeholder="e.g. 2 (Total Guests)"
                            className="w-full h-12 px-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none font-medium"
                          />
                        </div>
                        <div className="flex-1 relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-bold">$</span>
                          <input
                            type="number"
                            step="0.01"
                            value={tier.price}
                            onChange={(e) => updateTier(idx, 'price', e.target.value)}
                            placeholder="Total Price"
                            className="w-full h-12 pl-8 pr-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none font-bold"
                          />
                        </div>
                        <button type="button" onClick={() => removeTier(idx)} className="p-3 text-zinc-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors">
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-6 border-2 border-dashed border-zinc-200 rounded-2xl bg-zinc-50">
                    <p className="text-sm font-medium text-zinc-500">No custom tiers. The default Price (USD) will be multiplied by the guest count.</p>
                  </div>
                )}
              </div>

              {/* Tour Options & Timeslots */}
              <div className="pt-8 border-t border-zinc-100">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-800 tracking-wide uppercase flex items-center gap-2">
                      <List className="w-4 h-4 text-rose-500" />
                      Tour Options & Timeslots
                    </h3>
                    <p className="text-xs text-zinc-500 mt-1">Add variations like "Morning Safari" or "Full-Day" that tourists must choose from.</p>
                  </div>
                  <button type="button" onClick={addOption} className="text-sm font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 bg-rose-50 px-3 py-1.5 rounded-full transition-colors">
                    <Plus className="w-4 h-4" /> Add Option
                  </button>
                </div>

                {/* Hidden input for JSON */}
                <input
                  type="hidden"
                  name="tour_options"
                  value={JSON.stringify(
                    options.filter(o => o.title.trim() !== "").map(o => ({
                      title: o.title,
                      price_modifier: parseFloat(o.price_modifier) || 0
                    }))
                  )}
                />

                {options.length > 0 ? (
                  <div className="space-y-3">
                    {options.map((opt, idx) => (
                      <div key={`opt-${idx}`} className="flex gap-4 items-center animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="flex-[2]">
                          <input
                            type="text"
                            value={opt.title}
                            onChange={(e) => updateOption(idx, 'title', e.target.value)}
                            placeholder="e.g. Morning Safari (6:00 AM)"
                            className="w-full h-12 px-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none font-medium"
                          />
                        </div>
                        <div className="flex-1 relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 font-bold">+$</span>
                          <input
                            type="number"
                            step="0.01"
                            value={opt.price_modifier}
                            onChange={(e) => updateOption(idx, 'price_modifier', e.target.value)}
                            placeholder="Add-on Price"
                            className="w-full h-12 pl-10 pr-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none font-bold"
                          />
                        </div>
                        <button type="button" onClick={() => removeOption(idx)} className="p-3 text-zinc-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors">
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-6 border-2 border-dashed border-zinc-200 rounded-2xl bg-zinc-50">
                    <p className="text-sm font-medium text-zinc-500">No options added. The tour will not have a dropdown selector.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
          )}

          {/* STEP 3: STORYTELLING */}
          <div id="step-3" className={step === 3 ? "block animate-in fade-in slide-in-from-right-4 duration-500" : "hidden"}>
            <div className="mb-8">
              <h2 className="text-xl font-bold text-zinc-900">{isPlace ? "The story" : "Storytelling"}</h2>
              <p className="text-zinc-500 text-sm mt-1">{isPlace ? "Why should someone visit? Tips, history, and what to expect." : "Sell the experience. What makes it special?"}</p>
            </div>

            <div className="space-y-8">
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                  <Text className="w-4 h-4 text-rose-500" />
                  Full Description
                </label>
                <textarea
                  name="description"
                  defaultValue={initialData?.description}
                  placeholder="Describe the amazing experience..."
                  className="w-full h-40 p-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-base text-zinc-900 placeholder:text-zinc-300 resize-none leading-relaxed"
                  required
                />
                <p className="text-xs text-zinc-500 font-medium mt-1">Supports Markdown. Use '-' for bullet points and '**' for bold text.</p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                    <CheckSquare className="w-4 h-4 text-rose-500" />
                    {isPlace ? "Useful tips" : "What's included"}
                  </label>
                  <button type="button" onClick={addInclusion} className="text-sm font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 bg-rose-50 px-3 py-1.5 rounded-full transition-colors">
                    <Plus className="w-4 h-4" /> Add
                  </button>
                </div>
                <p className="text-xs text-zinc-500 font-medium">
                  {isPlace ? "Each row becomes a bullet on the Must see page. Icons are optional." : "Add each inclusion on its own row. Optional: upload a small icon for that bullet."}
                </p>
                <input type="hidden" name="inclusions" value={inclusionRows.map((row) => row.text).join("\n")} />
                <input type="hidden" name="inclusion_icons" value={JSON.stringify(inclusionRows.map((row) => row.icon_url))} />
                <div className="space-y-3">
                  {inclusionRows.map((row, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <label className="relative flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-zinc-200 bg-zinc-50 hover:border-rose-300">
                        {uploadingInclusionIndex === index ? (
                          <Loader2 className="h-5 w-5 animate-spin text-rose-500" />
                        ) : row.icon_url ? (
                          <img src={row.icon_url} alt="" className="h-full w-full object-contain p-1" />
                        ) : (
                          <ImageIcon className="h-5 w-5 text-zinc-400" />
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleInclusionIconUpload(index, e.target.files?.[0])}
                        />
                      </label>
                      <input
                        type="text"
                        value={row.text}
                        onChange={(e) => updateInclusionText(index, e.target.value)}
                        placeholder={isPlace ? "Open from 8:00 am to 5:00 pm" : "Surfboard rental"}
                        className="h-14 flex-1 rounded-2xl border-2 border-zinc-100 px-4 font-medium text-zinc-900 outline-none transition-all focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
                      />
                      <button
                        type="button"
                        onClick={() => removeInclusion(index)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-rose-500"
                        aria-label="Remove inclusion"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* STEP 4: FAQS */}
          <div id="step-4" className={step === 4 ? "block animate-in fade-in slide-in-from-right-4 duration-500" : "hidden"}>
            <div className="mb-8">
              <h2 className="text-xl font-bold text-zinc-900">Frequently Asked Questions</h2>
              <p className="text-zinc-500 text-sm mt-1">Anticipate customer questions and provide clear answers.</p>
            </div>

            <div className="space-y-8">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-zinc-800 tracking-wide uppercase flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-rose-500" />
                    Q&A Pairs
                  </h3>
                  <p className="text-xs text-zinc-500 mt-1">These will appear as an accordion on the public tour page.</p>
                </div>
                <button type="button" onClick={addFaq} className="text-sm font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 bg-rose-50 px-3 py-1.5 rounded-full transition-colors">
                  <Plus className="w-4 h-4" /> Add Question
                </button>
              </div>

              {/* Hidden input for JSON */}
              <input
                type="hidden"
                name="faqs"
                value={JSON.stringify(
                  faqs.filter(f => f.question.trim() !== "" && f.answer.trim() !== "").map(f => ({
                    question: f.question,
                    answer: f.answer
                  }))
                )}
              />

              {faqs.length > 0 ? (
                <div className="space-y-4">
                  {faqs.map((faq, idx) => (
                    <div key={`faq-${idx}`} className="p-5 bg-zinc-50 border border-zinc-200 rounded-2xl relative animate-in fade-in slide-in-from-bottom-2 duration-300">
                      <button type="button" onClick={() => removeFaq(idx)} className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors">
                        <Trash2 className="w-5 h-5" />
                      </button>

                      <div className="space-y-4 pr-12">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-zinc-800 uppercase tracking-wide">Question</label>
                          <input
                            type="text"
                            value={faq.question}
                            onChange={(e) => updateFaq(idx, 'question', e.target.value)}
                            placeholder="e.g. What should I bring?"
                            className="w-full h-12 px-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none font-medium"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-zinc-800 uppercase tracking-wide">Answer</label>
                          <textarea
                            value={faq.answer}
                            onChange={(e) => updateFaq(idx, 'answer', e.target.value)}
                            placeholder="e.g. Please bring sunscreen, a towel, and a reusable water bottle."
                            rows={3}
                            className="w-full p-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none font-medium resize-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center p-8 border-2 border-dashed border-zinc-200 rounded-2xl bg-zinc-50">
                  <p className="text-sm font-medium text-zinc-500">No FAQs added. The FAQ section will not be displayed.</p>
                </div>
              )}
            </div>
          </div>

          {/* STEP 5: MEDIA & PUBLISH */}
          <div id="step-5" className={step === 5 ? "block animate-in fade-in slide-in-from-right-4 duration-500" : "hidden"}>
            <div className="mb-8">
              <h2 className="text-xl font-bold text-zinc-900">Media & Launch</h2>
              <p className="text-zinc-500 text-sm mt-1">Make it look beautiful before going live.</p>
            </div>

            <div className="space-y-8">
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                  <ImageIcon className="w-4 h-4 text-rose-500" />
                  Cover Image / Video URL
                </label>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={previewImage}
                    onChange={(e) => {
                      setPreviewImage(e.target.value);
                      setCardImage(e.target.value);
                    }}
                    placeholder="Paste Cloudinary URL (.jpg or .mp4) here..."
                    className="flex-1 h-12 px-4 rounded-xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-medium text-sm text-zinc-900 placeholder:text-zinc-400"
                  />
                  {previewImage && (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewImage("");
                        setCardImage("");
                      }}
                      className="px-4 py-2 bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900 rounded-xl font-bold transition-colors text-sm"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Hidden input to pass the secure_url string to the form submission action */}
                <input type="hidden" name="cover_image_url" value={previewImage} />
                <input type="hidden" name="card_image_url" value={cardImage} />
                <input type="hidden" name="use_dark_text_desktop" value={useDarkTextDesktop ? "true" : "false"} />
                <input type="hidden" name="use_dark_text_mobile" value={useDarkTextMobile ? "true" : "false"} />

                <div className="flex items-center gap-3 mt-4 bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                  <input
                    type="checkbox"
                    id="useOriginalForCard"
                    checked={useOriginalForCard}
                    onChange={(e) => setUseOriginalForCard(e.target.checked)}
                    className="w-5 h-5 accent-rose-500 rounded cursor-pointer"
                  />
                  <div className="flex flex-col">
                    <label htmlFor="useOriginalForCard" className="text-sm font-bold text-zinc-900 cursor-pointer">
                      Use uncropped original for Tour Card
                    </label>
                    <p className="text-xs text-zinc-500">
                      If checked, the tall (uncropped) image is used on the home page grid.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 mt-4 bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                  <input
                    type="checkbox"
                    id="useDarkTextDesktop"
                    checked={useDarkTextDesktop}
                    onChange={(e) => setUseDarkTextDesktop(e.target.checked)}
                    className="w-5 h-5 accent-rose-500 rounded cursor-pointer"
                  />
                  <div className="flex flex-col">
                    <label htmlFor="useDarkTextDesktop" className="text-sm font-bold text-zinc-900 cursor-pointer">
                      Use Dark Text on Desktop
                    </label>
                    <p className="text-xs text-zinc-500">
                      Enable this if your cover photo is very bright on desktop screens, to ensure text legibility.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 mt-4 bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                  <input
                    type="checkbox"
                    id="useDarkTextMobile"
                    checked={useDarkTextMobile}
                    onChange={(e) => setUseDarkTextMobile(e.target.checked)}
                    className="w-5 h-5 accent-rose-500 rounded cursor-pointer"
                  />
                  <div className="flex flex-col">
                    <label htmlFor="useDarkTextMobile" className="text-sm font-bold text-zinc-900 cursor-pointer">
                      Use Dark Text on Mobile
                    </label>
                    <p className="text-xs text-zinc-500">
                      Enable this if your cover photo is very bright on mobile screens, to ensure text legibility.
                    </p>
                  </div>
                </div>

                {/* Media Dropzone Illusion */}
                <label
                  onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                  onDragLeave={(e) => { e.preventDefault(); setIsDragOver(false); }}
                  onDrop={handleDrop}
                  className={`mt-6 w-full aspect-[2/1] rounded-3xl border-2 overflow-hidden relative flex flex-col items-center justify-center transition-all duration-300 cursor-pointer ${isDragOver ? 'border-rose-500 bg-rose-50' :
                    previewImage ? 'border-transparent shadow-xl shadow-zinc-200/50 bg-zinc-900' :
                      'border-dashed border-zinc-300 bg-zinc-50 hover:bg-zinc-100 hover:border-zinc-400'
                    }`}
                >
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => e.target.files && handleImageUpload(e.target.files[0])}
                  />

                  {isUploadingImage ? (
                    <div className="flex flex-col items-center text-rose-500 z-10">
                      <Loader2 className="w-10 h-10 animate-spin mb-4" />
                      <span className="text-sm font-bold tracking-wide">UPLOADING...</span>
                    </div>
                  ) : previewImage ? (
                    <>
                      <Image
                        src={previewImage}
                        alt="Preview"
                        fill
                        className="object-cover animate-in fade-in duration-700"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center text-white font-bold tracking-widest backdrop-blur-sm z-10">
                        CLICK TO REPLACE
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center text-zinc-400 z-10">
                      <div className={`w-16 h-16 rounded-full bg-white shadow-sm flex items-center justify-center mb-4 transition-transform ${isDragOver ? 'scale-110' : ''}`}>
                        <ImageIcon className="w-8 h-8 text-zinc-300" />
                      </div>
                      <span className="text-base font-bold text-zinc-500">
                        {isDragOver ? "Drop image here" : "Click or Drag to Upload"}
                      </span>
                      <span className="text-xs font-medium mt-1">JPEG, PNG up to 5MB</span>
                    </div>
                  )}
                </label>
              </div>

              {/* GALLERY DROPZONE */}
              <div className="space-y-3 pt-8 border-t border-zinc-100">
                <label className="flex items-center justify-between text-sm font-bold text-zinc-800 tracking-wide uppercase">
                  <span className="flex items-center gap-2">
                    <Images className="w-4 h-4 text-rose-500" />
                    Gallery Photos (Optional)
                  </span>
                  <span className="text-xs text-zinc-400">{galleryImages.length} / 8</span>
                </label>

                {galleryImages.map((url, idx) => (
                  <input key={`gallery-${idx}`} type="hidden" name="gallery_urls" value={url} />
                ))}

                {galleryImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                    {galleryImages.map((url, idx) => (
                      <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden border border-zinc-200 group">
                        <Image src={url} alt={`Gallery ${idx + 1}`} fill className="object-cover" />
                        <button
                          type="button"
                          onClick={() => removeGalleryImage(idx)}
                          className="absolute top-2 right-2 bg-black/60 hover:bg-rose-500 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-all z-10"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {galleryImages.length < 8 && (
                  <label
                    onDragOver={(e) => { e.preventDefault(); setIsGalleryDragOver(true); }}
                    onDragLeave={(e) => { e.preventDefault(); setIsGalleryDragOver(false); }}
                    onDrop={handleGalleryDrop}
                    className={`w-full h-32 rounded-3xl border-2 flex flex-col items-center justify-center transition-all duration-300 cursor-pointer ${isGalleryDragOver ? 'border-rose-500 bg-rose-50' :
                      'border-dashed border-zinc-300 bg-zinc-50 hover:bg-zinc-100 hover:border-zinc-400'
                      }`}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => e.target.files && handleGalleryUpload(e.target.files)}
                    />
                    {isUploadingGallery ? (
                      <div className="flex flex-col items-center text-rose-500">
                        <Loader2 className="w-6 h-6 animate-spin mb-2" />
                        <span className="text-xs font-bold tracking-wide">UPLOADING...</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-zinc-400 pointer-events-none">
                        <Images className={`w-8 h-8 text-zinc-300 mb-2 transition-transform ${isGalleryDragOver ? 'scale-110' : ''}`} />
                        <span className="text-sm font-bold text-zinc-500">Click or Drag to add photos</span>
                      </div>
                    )}
                  </label>
                )}
              </div>

              <div className="space-y-3 pt-8 border-t border-zinc-100">
                <label className="flex items-center gap-2 text-sm font-bold text-zinc-800 tracking-wide uppercase">
                  <Eye className="w-4 h-4 text-rose-500" />
                  Visibility Status
                </label>
                <select
                  name="status"
                  className="w-full sm:w-1/2 h-14 px-5 rounded-2xl border-2 border-zinc-100 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 outline-none transition-all font-bold text-lg text-zinc-900 bg-white"
                  defaultValue={initialData?.status || "published"}
                >
                  <option value="published">Published (Live)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="mt-12 pt-8 border-t border-zinc-100 flex items-center justify-between">
          <button
            type="button"
            onClick={prevStep}
            className={`px-6 py-3.5 rounded-xl font-bold text-zinc-600 hover:bg-zinc-100 transition-colors ${step === 1 ? 'invisible' : 'visible'}`}
          >
            Previous
          </button>

          {step < TOTAL_STEPS && (
            <button
              key="continue-btn"
              type="button"
              onClick={nextStep}
              className="px-8 py-3.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl font-bold shadow-lg shadow-zinc-900/20 transition-all active:scale-95"
            >
              Continue
            </button>
          )}

          {step === TOTAL_STEPS && (
            <button
              key="submit-btn"
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-10 py-3.5 bg-rose-500 hover:bg-rose-600 disabled:opacity-50 disabled:active:scale-100 text-white rounded-xl font-bold shadow-xl shadow-rose-500/20 transition-all active:scale-95"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              {isSubmitting ? (isEditing ? "Updating..." : "Publishing...") : (isEditing ? "Save Changes" : (isPlace ? "Publish Place" : "Publish Tour"))}
            </button>
          )}
        </div>

        {cropImageSrc && (
          <ImageCropperModal
            imageSrc={cropImageSrc}
            isUploading={isUploadingImage}
            onCropComplete={uploadCroppedImage}
            onCancel={() => setCropImageSrc(null)}
          />
        )}
      </form>
    </div>
  )
}
