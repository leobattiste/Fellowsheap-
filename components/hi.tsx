import type { ComponentType, CSSProperties } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ImagesIcon,
  FavouriteIcon,
  Bookmark02Icon,
  Comment01Icon,
  SentIcon,
  SmileIcon,
  Copy01Icon,
  HealtcareIcon,
  HeartHandshakeIcon,
  DragDropVerticalIcon,
  QuoteDownIcon,
  LeftToRightListNumberIcon,
  LeftToRightListBulletIcon,
  RedoIcon,
  UndoIcon,
  Delete02Icon,
  ViewOffSlashIcon,
  Agreement01Icon,
  InformationCircleIcon,
  ArrowDown01Icon,
  CheckmarkCircle02Icon,
  ShoppingBasket01Icon,
  Home01Icon,
  BulbIcon,
  Bus01Icon,
  Mortarboard01Icon,
  Book02Icon,
  LaptopIcon,
  Medicine01Icon,
  ShampooIcon,
  TShirtIcon,
  Baby01Icon,
  Alert01Icon,
  Edit02Icon,
  ImageAdd01Icon,
  DocumentAttachmentIcon,
  Megaphone01Icon,
  School01Icon,
  Coins01Icon,
  Link01Icon,
  PlusSignIcon,
  HandHelpingIcon,
  Add01Icon,
  Alert02Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUp02Icon,
  BookOpen01Icon,
  Calendar03Icon,
  CalendarCheckIn01Icon,
  CalendarSetting01Icon,
  Call02Icon,
  Camera01Icon,
  Cancel01Icon,
  CancelCircleIcon,
  ChartBarLineIcon,
  CheckmarkBadge01Icon,
  Clock01Icon,
  Coffee01Icon,
  Navigation03Icon,
  User02Icon,
  Menu09Icon,
  Logout03Icon,
  XIcon,
  DiscoverCircleIcon,
  UserCircle02Icon,
  UserMultiple02Icon,
  UserAdd01Icon,
  GeometricShapes01Icon,
  CreditCardIcon,
  DashboardSpeed01Icon,
  DashboardSquare01Icon,
  GridViewIcon,
  DumbbellIcon,
  FaceIdIcon,
  Bookmark01Icon,
  File01Icon,
  Flag02Icon,
  GameController01Icon,
  HeartCheckIcon,
  HelpCircleIcon,
  HourglassIcon,
  Invoice01Icon,
  LanguageSquareIcon,
  LicenseIcon,
  Loading03Icon,
  Location01Icon,
  LockIcon,
  Logout01Icon,
  Mail01Icon,
  Message01Icon,
  Menu01Icon,
  Message02Icon,
  MoreHorizontalIcon,
  MoreVerticalIcon,
  Notification01Icon,
  PaintBoardIcon,
  PlantIcon,
  Refresh01Icon,
  Search01Icon,
  SecurityCheckIcon,
  Settings02Icon,
  Share01Icon,
  Shield01Icon,
  ShieldEnergyIcon,
  ShoppingBag01Icon,
  SlidersHorizontalIcon,
  ArrowUpDownIcon,
  StarIcon,
  Sun01Icon,
  Tag01Icon,
  Tick02Icon,
  Ticket01Icon,
  TreeIcon,
  UserCheck01Icon,
  UserIcon,
  UserMultipleIcon,
  Video01Icon,
  ViewIcon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";

/* Hugeicons wrapped with a simple className/strokeWidth API. Size comes from Tailwind classes. Stroke is fixed at 1.7 so every icon has the same weight (any strokeWidth prop is ignored). */
export type LucideIcon = ComponentType<{ className?: string; strokeWidth?: number; style?: CSSProperties; "aria-label"?: string }>;
type IconData = Parameters<typeof HugeiconsIcon>[0]["icon"];
const mk = (icon: IconData): LucideIcon =>
  function Icon({ className, style, "aria-label": label }) {
    return <HugeiconsIcon icon={icon} className={className} strokeWidth={1.7} style={style} aria-hidden={label ? undefined : true} aria-label={label} role={label ? "img" : undefined} />;
  };

export const ArrowUp = mk(ArrowUp02Icon);
export const ChevronLeft = mk(ArrowLeft01Icon);
export const ChevronRight = mk(ArrowRight01Icon);
export const MoreHorizontal = mk(MoreHorizontalIcon);
export const MoreVertical = mk(MoreVerticalIcon);
export const CalendarDays = mk(Calendar03Icon);
export const AlertTriangle = mk(Alert02Icon);
export const Video = mk(Video01Icon);
export const Phone = mk(Call02Icon);
export const Ban = mk(CancelCircleIcon);
export const Flag = mk(Flag02Icon);
export const UserRound = mk(UserIcon);
export const BadgeCheck = mk(CheckmarkBadge01Icon);
export const CreditCard = mk(CreditCardIcon);
export const Sprout = mk(PlantIcon);
export const LayoutDashboard = mk(DashboardSquare01Icon);
export const Grid = mk(GridViewIcon);
export const Bell = mk(Notification01Icon);
export const Menu = mk(Menu09Icon);
export const Shield = mk(Shield01Icon);
export const LifeBuoy = mk(HelpCircleIcon);
export const FileText = mk(File01Icon);
export const ScrollText = mk(LicenseIcon);
export const Users = mk(UserMultipleIcon);
export const LogOut = mk(Logout03Icon);
export const RotateCcw = mk(Refresh01Icon);
export const Gauge = mk(DashboardSpeed01Icon);
export const MapPin = mk(Location01Icon);
export const Star = mk(StarIcon);
export const ShieldCheck = mk(SecurityCheckIcon);
export const Camera = mk(Camera01Icon);
export const Plus = mk(Add01Icon);
export const X = mk(Cancel01Icon);
export const Loader2 = mk(Loading03Icon);
export const Check = mk(Tick02Icon);
export const Search = mk(Search01Icon);
export const MessageCircle = mk(Message01Icon);
export const CalendarCheck = mk(CalendarCheckIn01Icon);
export const Heart = mk(Bookmark01Icon);
export const Share = mk(Share01Icon);
export const Lock = mk(LockIcon);
export const Clock = mk(Clock01Icon);
export const Languages = mk(LanguageSquareIcon);
export const Compass = mk(DiscoverCircleIcon);
export const UserCircle = mk(User02Icon);
export const CloseX = mk(XIcon);
export const UsersGroup = mk(UserMultiple02Icon);
export const Mail = mk(Mail01Icon);
export const MessagesSquare = mk(Message02Icon);
export const Coffee = mk(Coffee01Icon);
export const Ticket = mk(Ticket01Icon);
export const Dumbbell = mk(DumbbellIcon);
export const Trees = mk(TreeIcon);
export const Palette = mk(PaintBoardIcon);
export const Gamepad2 = mk(GameController01Icon);
export const BookOpen = mk(BookOpen01Icon);
export const ShoppingBag = mk(ShoppingBag01Icon);
export const Sun = mk(Sun01Icon);
export const ScanFace = mk(FaceIdIcon);
export const SlidersHorizontal = mk(SlidersHorizontalIcon);
export const ArrowUpDown = mk(ArrowUpDownIcon);
export const UserCheck = mk(UserCheck01Icon);
export const Eye = mk(ViewIcon);
export const HeartHandshake = mk(HeartCheckIcon);
export const CalendarClock = mk(CalendarSetting01Icon);
export const Wallet = mk(Wallet01Icon);
export const Hourglass = mk(HourglassIcon);
export const Receipt = mk(Invoice01Icon);
export const ShieldAlert = mk(ShieldEnergyIcon);
export const Tags = mk(Tag01Icon);
export const BarChart3 = mk(ChartBarLineIcon);
export const Settings2 = mk(Settings02Icon);

/* Fundraising */
export const Basket = mk(ShoppingBasket01Icon);
export const House = mk(Home01Icon);
export const Bulb = mk(BulbIcon);
export const Bus = mk(Bus01Icon);
export const GradCap = mk(Mortarboard01Icon);
export const Books = mk(Book02Icon);
export const Laptop = mk(LaptopIcon);
export const Medicine = mk(Medicine01Icon);
export const Shampoo = mk(ShampooIcon);
export const Shirt = mk(TShirtIcon);
export const Baby = mk(Baby01Icon);
export const Alert = mk(Alert01Icon);
export const Edit = mk(Edit02Icon);
export const ImageAdd = mk(ImageAdd01Icon);
export const Attachment = mk(DocumentAttachmentIcon);
export const Megaphone = mk(Megaphone01Icon);
export const School = mk(School01Icon);
export const Coins = mk(Coins01Icon);
export const LinkIcon = mk(Link01Icon);
export const PlusSign = mk(PlusSignIcon);
export const HandHelping = mk(HandHelpingIcon);
export const CheckmarkCircle = mk(CheckmarkCircle02Icon);
export const ChevronDown = mk(ArrowDown01Icon);
export const Info = mk(InformationCircleIcon);
export const Handshake = mk(Agreement01Icon);
export const EyeOff = mk(ViewOffSlashIcon);
export const Trash2 = mk(Delete02Icon);
export const Undo = mk(UndoIcon);
export const Redo = mk(RedoIcon);
export const ListBullets = mk(LeftToRightListBulletIcon);
export const ListNumbers = mk(LeftToRightListNumberIcon);
export const Quote = mk(QuoteDownIcon);
export const DragHandle = mk(DragDropVerticalIcon);

export const Healthcare = mk(HealtcareIcon);
export const HeartHandshakeAlt = mk(HeartHandshakeIcon);
export const Smile = mk(SmileIcon);
export const Copy = mk(Copy01Icon);

export const HeartLike = mk(FavouriteIcon);
export const Bookmark = mk(Bookmark02Icon);
export const Comment = mk(Comment01Icon);
export const Send = mk(SentIcon);
export const UserMultiple = mk(UserMultiple02Icon);
export const Images = mk(ImagesIcon);
export const UserAdd = mk(UserAdd01Icon);
export const Layers = mk(GeometricShapes01Icon);
