"use client"
import AdminNavbar from "@/components/admin/admin-navbar"
import { ParticleBackground } from "@/components/layout/particle-background"
import { useDropzone } from "react-dropzone"

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter as AlertFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import ImageCropperDialog from "@/components/admin/image-cropper-dialog"
import Link from "next/link"
import { toast } from "sonner"
import { useEffect, useState, useMemo } from "react"
import {
  listMembers,
  createMember,
  updateMember,
  deleteMember,
} from "@/lib/firebase/firestore-service"
import { useDataCache } from "@/lib/cache/data-cache"

type Member = {
  _id: string
  name: string
  role: string
  department: string
  image: string
  isHead: boolean
  isCoreLeader?: boolean
}

const DEFAULT_DEPARTMENTS = [
  "Core Leadership",
  "Tech",
  "Marketing",
  "Documentation",
  "Logistics",
  "Design",
] as const

export default function MembersAdminPage() {
  const [members, setMembers] = useState<Member[]>([])

  const [name, setName] = useState("")
  const [role, setRole] = useState("")
  const [deptOptions, setDeptOptions] = useState<string[]>([...DEFAULT_DEPARTMENTS])
  const [department, setDepartment] = useState<string>(DEFAULT_DEPARTMENTS[0])
  const [addingCustomDept, setAddingCustomDept] = useState(false)
  const [customDept, setCustomDept] = useState("")
  const [image, setImage] = useState<string | undefined>(undefined)
  const [imageUrlInput, setImageUrlInput] = useState("")
  const [isHead, setIsHead] = useState(false)
  const [isCoreLeader, setIsCoreLeader] = useState(false)
  const { invalidate } = useDataCache()

  const [editOpen, setEditOpen] = useState(false)
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null)
  const [eName, setEName] = useState("")
  const [eRole, setERole] = useState("")
  const [eDepartment, setEDepartment] = useState<string>(DEFAULT_DEPARTMENTS[0])
  const [eAddingCustomDept, setEAddingCustomDept] = useState(false)
  const [eCustomDept, setECustomDept] = useState("")
  const [eImage, setEImage] = useState<string | undefined>(undefined)
  const [eImageUrlInput, setEImageUrlInput] = useState("")
  const [eIsHead, setEIsHead] = useState(false)
  const [eIsCoreLeader, setEIsCoreLeader] = useState(false)

  const [addCropOpen, setAddCropOpen] = useState(false)
  const [addCropSrc, setAddCropSrc] = useState<string | null>(null)
  const [addZoom, setAddZoom] = useState(1)

  const [editCropOpen, setEditCropOpen] = useState(false)
  const [editCropSrc, setEditCropSrc] = useState<string | null>(null)
  const [editZoom, setEditZoom] = useState(1)

  const [isSaving, setIsSaving] = useState(false)
  const [editIsSaving, setEditIsSaving] = useState(false)
  const [alertState, setAlertState] = useState({ open: false, title: "", description: "" })
  const openAlert = (title: string, description: string) => {
    setAlertState({ open: true, title, description })
  }

  useEffect(() => {
    async function fetchMembers() {
      try {
        const data = await listMembers()
        setMembers(data)
        const existingDepts = Array.from(new Set(data.map((m) => m.department).filter(Boolean)))
        if (existingDepts.length) {
          setDeptOptions((prev) => Array.from(new Set([...prev, ...existingDepts])))
        }
      } catch (err) {
        console.error("Failed to fetch members:", err)
        toast.error("Failed to fetch members")
      }
    }
    fetchMembers()
  }, [])

  const canAdd = useMemo(
    () =>
      name.trim().length > 1 &&
      role.trim().length > 1 &&
      (addingCustomDept ? customDept.trim() : department.trim()) &&
      image,
    [name, role, department, addingCustomDept, customDept, image]
  )

  function resetAddForm() {
    setName("")
    setRole("")
    setDepartment(DEFAULT_DEPARTMENTS[0])
    setAddingCustomDept(false)
    setCustomDept("")
    setImage(undefined)
    setImageUrlInput("")
    setIsHead(false)
    setIsCoreLeader(false)
  }

  async function addMember() {
    if (!canAdd || !image) return
    const finalDept = addingCustomDept ? customDept.trim() : department
    if (addingCustomDept && finalDept && !deptOptions.includes(finalDept)) {
      setDeptOptions((prev) => [...prev, finalDept])
    }

    try {
      setIsSaving(true)

      let imageUrl = image.trim()
      if (imageUrl.startsWith("data:image/")) {
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dataUrl: imageUrl, folder: "code-club/members" }),
        })
        const uploadData = await uploadRes.json().catch(() => ({}))
        if (!uploadRes.ok || !uploadData.url) {
          openAlert("Upload Unavailable", "Cloudinary upload is not configured. Please paste an https:// image URL instead.")
          return
        }
        imageUrl = uploadData.url
      }
      if (imageUrl.length > 1000) {
        openAlert("Image URL Too Long", "Image URLs must be 1000 characters or fewer.")
        return
      }

      const createdMember = await createMember({
        name: name.trim(),
        role: role.trim(),
        department: finalDept,
        image: imageUrl,
        isHead,
        isCoreLeader,
      })
      setMembers((prev) => [...prev, createdMember])
      invalidate()
      resetAddForm()
      toast.success("Member added!")
    } catch (err) {
      console.error("Error adding member:", err)
      openAlert("Add Member Failed", err instanceof Error ? err.message : "Failed to add member. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  async function removeMember(id: string) {
    try {
      await deleteMember(id)
      setMembers((prev) => prev.filter((m) => m._id !== id))
      invalidate()
      toast.success("Member deleted")
    } catch (err) {
      console.error(err)
      toast.error(err instanceof Error ? err.message : "Failed to delete member")
    }
  }

  const onAddDrop = (file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAddCropSrc(reader.result)
        setAddCropOpen(true)
      }
    }
    reader.readAsDataURL(file)
  }

  const { getRootProps: getAddRootProps, getInputProps: getAddInputProps } = useDropzone({
    onDrop: (files) => onAddDrop(files?.[0]),
    multiple: false,
    accept: { "image/*": [] },
  })

  const openEditDialog = (member: Member) => {
    setEditingMemberId(member._id)
    setEName(member.name)
    setERole(member.role)
    setEDepartment(member.department || DEFAULT_DEPARTMENTS[0])
    setEImage(member.image)
    setEImageUrlInput(member.image?.startsWith("http") ? member.image : "")
    setEIsHead(member.isHead)
    setEIsCoreLeader(member.isCoreLeader || false)
    setEAddingCustomDept(false)
    setECustomDept("")
    setEditOpen(true)
  }

  const resetEditForm = () => {
    setEditingMemberId(null)
    setEName("")
    setERole("")
    setEDepartment(DEFAULT_DEPARTMENTS[0])
    setEAddingCustomDept(false)
    setECustomDept("")
    setEImage(undefined)
    setEImageUrlInput("")
    setEIsHead(false)
    setEIsCoreLeader(false)
  }

  const saveEdit = async () => {
    if (!editingMemberId || !eName.trim() || !eRole.trim() || !(eAddingCustomDept ? eCustomDept.trim() : eDepartment.trim())) return
    const finalDept = eAddingCustomDept ? eCustomDept.trim() : eDepartment
    if (eAddingCustomDept && finalDept && !deptOptions.includes(finalDept)) {
      setDeptOptions((prev) => [...prev, finalDept])
    }

    try {
      setEditIsSaving(true)

      let imageUrl = (eImage || "/placeholder.svg").trim()
      if (imageUrl.startsWith("data:image/")) {
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dataUrl: imageUrl, folder: "code-club/members" }),
        })
        const uploadData = await uploadRes.json().catch(() => ({}))
        if (!uploadRes.ok || !uploadData.url) {
          openAlert("Upload Unavailable", "Cloudinary upload is not configured. Please paste an https:// image URL instead.")
          return
        }
        imageUrl = uploadData.url
      }
      if (imageUrl.length > 1000) {
        openAlert("Image URL Too Long", "Image URLs must be 1000 characters or fewer.")
        return
      }

      const updated = await updateMember(editingMemberId, {
        name: eName.trim(),
        role: eRole.trim(),
        department: finalDept,
        image: imageUrl,
        isHead: eIsHead,
        isCoreLeader: eIsCoreLeader,
      })
      setMembers((prev) => prev.map((m) => (m._id === editingMemberId ? updated : m)))
      invalidate()
      setEditOpen(false)
      resetEditForm()
      toast.success("Member updated!")
    } catch (err) {
      console.error("Error saving member:", err)
      openAlert("Update Failed", err instanceof Error ? err.message : "Failed to update member.")
    } finally {
      setEditIsSaving(false)
    }
  }

  const onEditDrop = (file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setEditCropSrc(reader.result)
        setEditCropOpen(true)
      }
    }
    reader.readAsDataURL(file)
  }

  const { getRootProps: getEditRootProps, getInputProps: getEditInputProps } = useDropzone({
    onDrop: (files) => onEditDrop(files?.[0]),
    multiple: false,
    accept: { "image/*": [] },
  })

  const canEdit = useMemo(
    () =>
      eName.trim().length > 1 &&
      eRole.trim().length > 1 &&
      (eAddingCustomDept ? eCustomDept.trim() : eDepartment.trim()) &&
      eImage,
    [eName, eRole, eDepartment, eAddingCustomDept, eCustomDept, eImage]
  )

  return (
    <main className="relative min-h-screen">
      <AdminNavbar />
      <ParticleBackground />
      <div className="mx-auto max-w-5xl px-4 pt-28 pb-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Manage Members</h1>
        <Button asChild variant="outline">
          <Link href="/admin">← Back to Admin</Link>
        </Button>
      </div>

      {/* Members List */}
      <Card className="glass-card rounded-xl p-6 mb-8">
        <h2 className="mb-4 text-lg font-semibold">Members</h2>
        {members.length === 0 ? (
          <p className="text-sm text-muted-foreground">No members yet. Use the form below to add new members.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((m) => (
              <Card key={m._id} className="glass-card p-4">
                <CardContent className="p-0">
                  <div className="flex items-center gap-3">
                    <img
                      src={m.image || "/placeholder.svg"}
                      loading="lazy"
                      alt={`${m.name} avatar`}
                      width={64}
                      height={64}
                      className="rounded-full object-cover w-16 h-16"
                    />
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{m.name}</div>
                      <div className="truncate text-sm text-muted-foreground">{m.role}</div>
                      <div className="truncate text-xs text-muted-foreground/80">
                        {m.department || "—"} {m.isHead ? "• Head" : ""}
                      </div>
                      <div className="truncate text-xs text-muted-foreground/80">
                        {m.isCoreLeader ? "• Core Leader" : ""}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => openEditDialog(m)}>Edit</Button>
                    <Button size="sm" variant="destructive" onClick={() => removeMember(m._id)}>Delete</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </Card>

      {/* Add Member Form */}
      <Card className="glass-card rounded-xl p-6">
        <h2 className="mb-4 text-lg font-semibold">Add Member</h2>
        <div className="grid gap-6">
          <div {...getAddRootProps({ className: "mx-auto w-full max-w-sm rounded-lg border-2 border-dashed p-4 text-center cursor-pointer" })}>
            <input {...getAddInputProps()} />
            {image ? (
              <div className="relative w-56 overflow-hidden rounded-md mx-auto" style={{ paddingTop: "100%" }}>
                <img src={image} alt="Uploaded preview" className="absolute inset-0 h-full w-full object-cover" />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Drag & drop here, or click to select</p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="add-avatar-url">Or paste Avatar URL</Label>
            <div className="flex gap-2">
              <Input
                id="add-avatar-url"
                value={imageUrlInput}
                onChange={(e) => {
                  setImageUrlInput(e.target.value)
                  if (e.target.value.trim()) setImage(e.target.value.trim())
                }}
                placeholder="https://example.com/avatar.jpg"
                className="glass"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" className="glass" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="role">Role</Label>
              <Input id="role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Team Member" className="glass" />
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Department</Label>
            <Select
              value={addingCustomDept ? "__custom__" : department}
              onValueChange={(v) => {
                if (v === "__custom__") setAddingCustomDept(true)
                else { setAddingCustomDept(false); setDepartment(v) }
              }}
            >
              <SelectTrigger className="glass"><SelectValue placeholder="Select department" /></SelectTrigger>
              <SelectContent>
                {deptOptions.map((opt) => (<SelectItem key={opt} value={opt}>{opt}</SelectItem>))}
                <SelectItem value="__custom__">+ Add new department</SelectItem>
              </SelectContent>
            </Select>
            {addingCustomDept && <Input value={customDept} onChange={(e) => setCustomDept(e.target.value)} placeholder="Type new department" className="glass" />}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>Department Head/Lead</Label>
              <Select value={isHead ? "yes" : "no"} onValueChange={(v) => setIsHead(v === "yes")}>
                <SelectTrigger className="glass"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Core Leader</Label>
              <Select value={isCoreLeader ? "yes" : "no"} onValueChange={(v) => setIsCoreLeader(v === "yes")}>
                <SelectTrigger className="glass"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <Button onClick={addMember} disabled={!canAdd || isSaving} className="bg-cyan-600 hover:bg-cyan-700">
            {isSaving ? "Uploading & Saving..." : "Add Member"}
          </Button>
        </div>
      </Card>

      <ImageCropperDialog
        open={addCropOpen}
        onOpenChange={setAddCropOpen}
        src={addCropSrc || "/placeholder.svg"}
        onCropped={(dataUrl) => { setImage(dataUrl ?? ""); setAddCropOpen(false) }}
        zoom={addZoom}
        setZoom={setAddZoom}
        aspect={1}
        outputWidth={512}
        outputHeight={512}
      />

      <Dialog open={editOpen} onOpenChange={(v) => !v && setEditOpen(false)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Edit Member</DialogTitle></DialogHeader>
          <div className="grid gap-6">
            <div {...getEditRootProps({ className: "mx-auto w-full max-w-sm rounded-lg border-2 border-dashed p-4 text-center cursor-pointer" })}>
              <input {...getEditInputProps()} />
              {eImage ? (
                <div className="relative w-56 overflow-hidden rounded-md mx-auto" style={{ paddingTop: "100%" }}>
                  <img src={eImage} alt="Uploaded preview" className="absolute inset-0 h-full w-full object-cover" />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Drag & drop here, or click to select</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label>Or paste Avatar URL</Label>
              <Input
                value={eImageUrlInput}
                onChange={(e) => {
                  setEImageUrlInput(e.target.value)
                  if (e.target.value.trim()) setEImage(e.target.value.trim())
                }}
                placeholder="https://example.com/avatar.jpg"
                className="glass"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2"><Label>Name</Label><Input value={eName} onChange={(e) => setEName(e.target.value)} className="glass" /></div>
              <div className="grid gap-2"><Label>Role</Label><Input value={eRole} onChange={(e) => setERole(e.target.value)} className="glass" /></div>
            </div>

            <div className="grid gap-2">
              <Label>Department</Label>
              <Select value={eAddingCustomDept ? "__custom__" : eDepartment} onValueChange={(v) => {
                if (v === "__custom__") setEAddingCustomDept(true)
                else { setEAddingCustomDept(false); setEDepartment(v) }
              }}>
                <SelectTrigger className="glass"><SelectValue placeholder="Select department" /></SelectTrigger>
                <SelectContent>
                  {deptOptions.map((opt) => (<SelectItem key={opt} value={opt}>{opt}</SelectItem>))}
                  <SelectItem value="__custom__">+ Add new department</SelectItem>
                </SelectContent>
              </Select>
              {eAddingCustomDept && <Input value={eCustomDept} onChange={(e) => setECustomDept(e.target.value)} placeholder="Type new department" className="glass" />}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label>Department Head/Lead</Label>
                <Select value={eIsHead ? "yes" : "no"} onValueChange={(v) => setEIsHead(v === "yes")}>
                  <SelectTrigger className="glass"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Core Leader</Label>
                <Select value={eIsCoreLeader ? "yes" : "no"} onValueChange={(v) => setEIsCoreLeader(v === "yes")}>
                  <SelectTrigger className="glass"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter className="mt-4 flex justify-between">
            <Button variant="outline" onClick={() => { setEditOpen(false); resetEditForm() }}>Cancel</Button>
            <Button onClick={saveEdit} disabled={!canEdit || editIsSaving}>{editIsSaving ? "Uploading & Saving..." : "Save Changes"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ImageCropperDialog
        open={editCropOpen}
        onOpenChange={setEditCropOpen}
        src={editCropSrc || "/placeholder.svg"}
        onCropped={(dataUrl) => { setEImage(dataUrl ?? ""); setEditCropOpen(false) }}
        zoom={editZoom}
        setZoom={setEditZoom}
        aspect={1}
        outputWidth={512}
        outputHeight={512}
      />

      <AlertDialog open={alertState.open} onOpenChange={(open) => setAlertState((prev) => ({ ...prev, open }))}>
        <AlertDialogContent className="glass-card">
          <AlertDialogHeader>
            <AlertDialogTitle>{alertState.title}</AlertDialogTitle>
            <AlertDialogDescription>{alertState.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertFooter>
            <AlertDialogAction>OK</AlertDialogAction>
          </AlertFooter>
        </AlertDialogContent>
      </AlertDialog>
      </div>
    </main>
  )
}
